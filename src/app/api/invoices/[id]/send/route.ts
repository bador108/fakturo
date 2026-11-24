import { auth } from '@clerk/nextjs/server'
import { logRuntimeError } from '@/lib/runtime-log'
import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { renderPdfFromHtml } from '@/lib/pdfBrowser'
import { renderBrandedEmail } from '@/lib/emailTemplate'
import { invoiceEmail, prepareInvoiceDocument } from '@/lib/invoiceRender'
import { getUserRegion } from '@/lib/userCountry'
import { apiT } from '@/lib/apiLocale'
import { Resend } from 'resend'
import { consumeInvoiceSendLimits, parseRecipientEmail } from '@/lib/invoiceSendGuard'
import { getEffectivePlan } from '@/lib/stripe'
import { isPaid } from '@/lib/plan'

// Puppeteer/Chromium potřebuje víc času než výchozích 10s, hlavně na cold startu
export const maxDuration = 30

export async function POST(req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const t = await apiT(req)
  const body = await req.json().catch(() => null) as { email?: unknown } | null
  if (!body?.email) return NextResponse.json({ error: t('emailMissing') }, { status: 400 })
  // Přesně jedna platná adresa. Pole adres nebo seznam oddělený čárkou neprojde.
  const email = parseRecipientEmail(body.email)
  if (!email) return NextResponse.json({ error: t('emailInvalid'), code: 'INVALID' }, { status: 400 })

  const db = createServiceClient()
  const { data: invoice, error } = await db
    .from('invoices')
    .select('*, invoice_items(*)')
    .eq('id', params.id)
    .eq('user_id', userId)
    .single()

  if (error || !invoice) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  // Faktura importovaná z PDF je archivní kopie cizího dokladu, odkaz ani nový PDF z ní Fakturo nevytváří
  if (invoice.import_source === 'pdf') return NextResponse.json({ error: t('pdfImportedNoSend') }, { status: 409 })

  // Limity až po ověření vlastníka faktury, ať cizí ID nespotřebuje kvótu.
  const { data: user } = await db.from('users').select('plan, email').eq('id', userId).single()
  const paid = isPaid(getEffectivePlan(user?.plan ?? 'free', user?.email))
  if (await consumeInvoiceSendLimits(userId, email, paid) !== 'ok') {
    logRuntimeError({ source: 'handled', area: 'email', code: 'EMAIL_SEND_FAILED', method: 'POST', status: 429 })
    return NextResponse.json({ error: t('sendLimit'), code: 'RATE_LIMITED' }, { status: 429 })
  }

  try {
    // PDF i e-mail v jazyce dokladu (u faktury → jazyk uživatele)
    const { locale } = await getUserRegion(userId)
    const { html, ctx, fileName } = await prepareInvoiceDocument(invoice, invoice.invoice_items ?? [], locale)
    const pdfBuffer = await renderPdfFromHtml(html)
    const { subject, bodyHtml } = invoiceEmail(invoice, ctx)

    const resend = new Resend(process.env.RESEND_API_KEY)

    const { error: mailErr } = await resend.emails.send({
      from: 'Fakturo <info@fakturo.online>',
      to: email,
      replyTo: invoice.sender_email || undefined,
      subject,
      html: renderBrandedEmail({
        senderName: invoice.sender_name,
        senderLogoUrl: invoice.sender_logo_url,
        bodyHtml,
        locale: ctx.locale,
      }),
      attachments: [{ filename: fileName, content: Buffer.from(pdfBuffer) }],
    })

    if (mailErr) {
      logRuntimeError({ source: 'handled', area: 'email', code: 'EMAIL_SEND_FAILED', method: 'POST' })
      return NextResponse.json({ error: t('sendFailed') }, { status: 500 })
    }

    // Update client_email if not set
    if (!invoice.client_email && email) {
      await db.from('invoices').update({ client_email: email }).eq('id', params.id)
    }

    return NextResponse.json({ success: true })
  } catch {
    logRuntimeError({ source: 'handled', area: 'email', method: 'POST' })
    return NextResponse.json({ error: t('sendFailed') }, { status: 500 })
  }
}
