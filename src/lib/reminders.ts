import { getTranslations } from 'next-intl/server'
import { createServiceClient } from '@/lib/supabase'
import { getCountry, isLocale, type Locale } from '@/lib/countries'
import { getEffectivePlan } from '@/lib/stripe'
import { isPro } from '@/lib/plan'
import { escapeHtml as esc, formatCurrency, formatDate } from '@/lib/utils'
import { renderBrandedEmail } from '@/lib/emailTemplate'
import { DEFAULT_REMINDER_DAYS, DEFAULT_REMINDER_TONE, buildReminder, isReminderTone, type ReminderCopy, type ReminderT } from '@/lib/reminderConfig'
import { Resend } from 'resend'
import { randomUUID } from 'node:crypto'
import type { CreateEmailOptions } from 'resend'

interface ReminderInvoice {
  invoice_number: string
  total: number
  currency: string
  due_date: string
  public_token: string | null
}

/** ordinal 0 = připomínka před splatností, 1+ = kolikátá upomínka po splatnosti */
function reminderBodyHtml(inv: ReminderInvoice, copy: ReminderCopy, ordinal: number, t: ReminderT, formatLocale: string): string {
  const overdue = ordinal > 0
  const link = inv.public_token
    ? `${process.env.NEXT_PUBLIC_APP_URL ?? 'https://fakturo.online'}${formatLocale.startsWith('cs') ? '' : `/${formatLocale.slice(0, 2)}`}/f/${inv.public_token}`
    : null
  return `
    ${overdue ? `<span style="display:inline-block;font-size:11px;font-weight:600;color:#b91c1c;background:#fef2f2;border-radius:999px;padding:3px 10px;margin:0 0 10px">${esc(t('emailBadge', { ordinal }))}</span>` : ''}
    <h2 style="font-size:18px;font-weight:700;margin:0 0 8px;color:#0c0c0e">${esc(copy.subject)}</h2>
    <p style="color:#64748b;font-size:14px;margin:0 0 24px;line-height:1.55">${esc(copy.greeting)}<br/>${esc(copy.text)}</p>
    <table style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:0">
      <tr><td style="color:#64748b;padding:4px 0">${esc(t('emailInvoiceNumber'))}</td><td style="text-align:right;font-weight:600">${esc(inv.invoice_number)}</td></tr>
      <tr><td style="color:#64748b;padding:4px 0">${esc(t('emailDueDate'))}</td><td style="text-align:right;font-weight:600">${esc(formatDate(inv.due_date, formatLocale))}</td></tr>
      <tr><td style="color:#64748b;padding:4px 0">${esc(t('emailAmount'))}</td><td style="text-align:right;font-weight:700;font-size:16px;color:${overdue ? '#dc2626' : '#0c0c0e'}">${esc(formatCurrency(inv.total, inv.currency, formatLocale))}</td></tr>
    </table>
    ${link ? `
    <div style="text-align:center;margin:24px 0 0">
      <a href="${esc(link)}" style="display:inline-block;background:#16a34a;color:#fff;font-size:14px;font-weight:600;text-decoration:none;padding:12px 28px;border-radius:8px">
        ${esc(t('emailCta'))}
      </a>
      <p style="color:#94a3b8;font-size:11px;margin-top:8px">${esc(t('emailCtaHint'))}</p>
    </div>` : ''}
  `
}

/** Projde odeslané faktury blízko/po splatnosti a pošle klientům upomínky e-mailem (Pro funkce). */
export async function runReminders({ deadline = Date.now() + 50_000 }: { deadline?: number } = {}): Promise<{ sent: number; failed: number }> {
  const db = createServiceClient()
  const today = new Date().toISOString().slice(0, 10)

  const { data: invoices, error: invoicesError } = await db
    .from('invoices')
    .select('id, invoice_number, client_name, client_email, total, currency, due_date, public_token, user_id, sender_name, sender_logo_url')
    .eq('status', 'sent')
    .lte('due_date', new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10))

  if (invoicesError) throw new Error('REMINDERS_DATABASE_UNAVAILABLE')
  const userIds = Array.from(new Set((invoices ?? []).map(i => i.user_id)))
  const { data: users, error: usersError } = userIds.length ? await db
    .from('users')
    .select('*')
    .in('id', userIds) : { data: [], error: null }

  if (usersError) throw new Error('REMINDERS_DATABASE_UNAVAILABLE')
  const userMap = new Map((users ?? []).map(u => [u.id, u]))

  for (const inv of invoices ?? []) {
    if (!inv.client_email) continue

    const user = userMap.get(inv.user_id)
    if (!user) continue
    if (!isPro(getEffectivePlan(user.plan, user.email))) continue // Upomínky jsou Pro funkce

    // kladné = dní před splatností, záporné = dní po splatnosti (stejně jako v Nastavení)
    const reminderDays: number[] = user.reminder_days ?? DEFAULT_REMINDER_DAYS
    const diffDays = Math.round((new Date(inv.due_date).getTime() - new Date(today).getTime()) / 86400000)
    if (!reminderDays.includes(diffDays)) continue

    // kolikátá upomínka po splatnosti to pro tuhle fakturu je (1. mile, 2. jasněji, 3. důrazně)
    let ordinal = 0
    if (diffDays < 0) {
      const { count, error: historyError } = await db
        .from('invoice_reminders')
        .select('id', { count: 'exact', head: true })
        .eq('invoice_id', inv.id)
        .gt('days_offset', 0)
      if (historyError) throw new Error('REMINDERS_DATABASE_UNAVAILABLE')
      ordinal = (count ?? 0) + 1
    }

    const tone = isReminderTone(user.reminder_tone) ? user.reminder_tone : DEFAULT_REMINDER_TONE
    // Upomínka jde v jazyce dodavatele (jak si ho nastavil), čísla a data podle jeho země.
    const locale: Locale = isLocale(user.locale) ? user.locale : 'cs'
    const formatLocale = getCountry(user.country).formatLocale
    const t = (await getTranslations({ locale, namespace: 'reminders' })) as unknown as ReminderT
    const copy = buildReminder(t, { tone, ordinal, days: diffDays, invoiceNumber: inv.invoice_number, senderName: inv.sender_name })

    const payload = {
      from: 'Fakturo <info@fakturo.online>',
      to: inv.client_email,
      replyTo: user.email,
      subject: copy.subject,
      html: renderBrandedEmail({
        senderName: inv.sender_name,
        senderLogoUrl: inv.sender_logo_url,
        bodyHtml: reminderBodyHtml(inv, copy, ordinal, t, formatLocale),
        locale,
      }),
    }
    const { error } = await db.rpc('enqueue_invoice_reminder', { p_invoice_id: inv.id, p_days_offset: -diffDays, p_payload: payload })
    if (error) throw new Error('REMINDERS_DATABASE_UNAVAILABLE')
  }

  return deliverReminderOutbox({ deadline })
}

/** Retry-only worker: it does not regenerate today's reminder candidates. */
export async function deliverReminderOutbox({ deadline = Date.now() + 50_000, limit = 20 }: { deadline?: number; limit?: number } = {}): Promise<{ sent: number; failed: number }> {
  const db = createServiceClient()
  const resend = new Resend(process.env.RESEND_API_KEY)
  let sent = 0
  let failed = 0
  // Include earlier failed deliveries even when today is no longer the reminder
  // date. The RPC lease and immutable payload make concurrent/manual runs safe.
  const { data: pending, error: pendingError } = await db.from('invoice_reminder_outbox').select('id, invoice_id').in('status', ['pending', 'sending']).lte('next_attempt_at', new Date().toISOString()).order('created_at').limit(Math.min(100, Math.max(1, limit)))
  if (pendingError) throw new Error('REMINDERS_DATABASE_UNAVAILABLE')
  for (const row of pending ?? []) {
    if (deadline - Date.now() < 12_000) break
    const token = randomUUID()
    const { data: job, error: claimError } = await db.rpc('claim_invoice_reminder', { p_id: row.id, p_lease_token: token })
    if (claimError) throw new Error('REMINDERS_DATABASE_UNAVAILABLE')
    if (!job) continue
    // The claim rechecks current invoice status and returns its actual owner.
    // A retry can belong to an invoice outside today's bounded candidate list.
    const { data: user, error: ownerError } = await db.from('users').select('id,plan,email').eq('id', job.user_id).single()
    if (ownerError) throw new Error('REMINDERS_DATABASE_UNAVAILABLE')
    let outcome: 'sent' | 'retry' | 'cancelled' = 'cancelled'
    let providerId: string | null = null
    if (user && isPro(getEffectivePlan(user.plan, user.email))) {
      try {
        const result = await resend.emails.send(job.payload as CreateEmailOptions, { idempotencyKey: `invoice-reminder/${job.id}`, signal: AbortSignal.timeout(10_000) })
        outcome = !result.error && result.data?.id ? 'sent' : 'retry'
        providerId = result.data?.id ?? null
      } catch {
        outcome = 'retry'
      }
    }
    const { data: finished, error: finishError } = await db.rpc('finish_invoice_reminder', { p_id: row.id, p_lease_token: token, p_outcome: outcome, p_provider_id: providerId })
    if (finishError || finished !== true) throw new Error('REMINDERS_DATABASE_UNAVAILABLE')
    if (outcome === 'sent') sent++
    else if (outcome === 'retry') failed++
  }

  return { sent, failed }
}
