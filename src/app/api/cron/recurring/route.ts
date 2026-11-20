import { nextFutureRecurrence } from '@/lib/recurrence'
import { logRuntimeError } from '@/lib/runtime-log'
import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { getEffectivePlan } from '@/lib/stripe'
import { isPro } from '@/lib/plan'
import { generateInvoiceNumber, calcTotals } from '@/lib/utils'
import { runInvoiceEmailOutbox } from '@/lib/invoiceEmailDelivery'
import { getCountry } from '@/lib/countries'
import { exchangeRateForIssue, logInvoiceEvent } from '@/lib/invoiceLifecycle'
import type { RecurringInvoice } from '@/types'

export const maxDuration = 60 // víc šablon může znamenat víc PDF renderů v jednom běhu

// Generuje skutečné faktury z aktivních šablon, jejichž next_date už nastal — a to jen
// uživatelům s Pro plánem (funkce je gatovaná stejně jako její vytvoření v /api/recurring).
export async function GET(req: Request) {
  // Bez nastaveného CRON_SECRET by se porovnávalo s "Bearer undefined" a šlo by ho poslat zvenčí.
  const secret = process.env.CRON_SECRET
  if (!secret) return NextResponse.json({ error: 'CRON_SECRET není nastavený' }, { status: 503 })
  if (req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const db = createServiceClient()
  const deliveryDeadline = Date.now() + 50_000
  const today = new Date().toISOString().slice(0, 10)
  let generated = 0
  let skipped = 0
  let failed = 0

  const { data: due, error: dueError } = await db
    .from('recurring_invoices')
    .select('*')
    .eq('is_active', true)
    .lte('next_date', today)

  if (dueError) return NextResponse.json({ error: 'Recurring lookup failed' }, { status: 503 })
  if (!due?.length) return NextResponse.json({ generated: 0 })

  const userIds = Array.from(new Set(due.map(r => r.user_id)))
  const { data: users, error: usersError } = await db.from('users').select('id, plan, email').in('id', userIds)
  if (usersError) return NextResponse.json({ error: 'Account lookup failed' }, { status: 503 })
  const userMap = new Map((users ?? []).map(u => [u.id, u]))

  for (const template of due as RecurringInvoice[]) {
    const user = userMap.get(template.user_id)
    if (!user || !isPro(getEffectivePlan(user.plan, user.email))) {
      // Není (už) Pro — šablonu nechat ležet, next_date se posune až zase bude mít nárok.
      skipped++
      continue
    }

    try {
      const { data: lastInvoice } = await db
        .from('invoices')
        .select('invoice_number')
        .eq('user_id', template.user_id).is('import_source', null)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      let invoiceNumber = generateInvoiceNumber(lastInvoice?.invoice_number)
      const dueDate = new Date(Date.now() + template.due_days * 86400000).toISOString().slice(0, 10)
      const { subtotal, vat_amount, total } = calcTotals(template.items, template.vat_rate > 0, false)
      // Vystavuje se rovnou — u cizí měny s českou DPH kurz ČNB k DUZP pro přepočet daně na Kč
      const exchange_rate = await exchangeRateForIssue({ currency: template.currency, vat_payer: template.vat_rate > 0, reverse_charge: false, sender_country: template.sender_country, duzp: today, issue_date: today })

      const header = {
          user_id: template.user_id,
          invoice_number: invoiceNumber,
          invoice_type: 'faktura',
          variable_symbol: invoiceNumber.replace(/\D/g, ''),
          status: 'sent',
          issue_date: today,
          duzp: today,
          due_date: dueDate,
          sender_name: template.sender_name,
          sender_address: template.sender_address,
          sender_city: template.sender_city,
          sender_zip: template.sender_zip,
          sender_country: template.sender_country,
          sender_ico: template.sender_ico,
          sender_dic: template.sender_dic,
          sender_bank: template.sender_bank,
          sender_iban: template.sender_iban,
          sender_email: template.sender_email,
          sender_phone: template.sender_phone,
          client_name: template.client_name,
          client_address: template.client_address,
          client_city: template.client_city,
          client_zip: template.client_zip,
          client_country: template.client_country,
          client_ico: template.client_ico,
          client_dic: template.client_dic,
          client_email: template.client_email,
          currency: template.currency,
          subtotal,
          vat_amount,
          total,
          vat_payer: template.vat_rate > 0,
          reverse_charge: false,
          exchange_rate,
          notes: template.notes,
          // Sloupec language přidává migrace 13 — bez vybraného jazyka ho neposíláme vůbec
          ...(template.language ? { language: template.language } : {}),
      }

      const items = template.items.map((item, i) => ({
        position: i,
        description: item.description,
        quantity: item.quantity,
        unit: item.unit,
        unit_price: item.unit_price,
        vat_rate: item.vat_rate ?? template.vat_rate ?? getCountry(template.sender_country).vatRates[0],
      }))
      let invoice = null
      for (let attempt = 0; attempt < 3; attempt++) {
        header.invoice_number = invoiceNumber
        header.variable_symbol = invoiceNumber.replace(/\D/g, '')
        const result = await db.rpc('generate_recurring_invoice_atomic', {
          p_user_id: template.user_id, p_template_id: template.id, p_expected_date: template.next_date,
          p_expected_updated_at: template.updated_at,
          p_next_date: nextFutureRecurrence(template.next_date, template.recurrence, today, template.recurrence_anchor_date || template.next_date),
          p_header: header, p_items: items,
        })
        if (!result.error) { invoice = result.data; break }
        if (result.error.code !== '23505' || attempt === 2) throw result.error
        const { data: latest, error } = await db.from('invoices').select('invoice_number')
          .eq('user_id', template.user_id).is('import_source', null).order('created_at', { ascending: false }).limit(1).maybeSingle()
        if (error) throw error
        invoiceNumber = generateInvoiceNumber(latest?.invoice_number)
      }
      if (!invoice) { skipped++; continue }
      await logInvoiceEvent(db, invoice.id, template.user_id, 'issued', { source: 'recurring' })

      generated++
    } catch {
      failed++
      logRuntimeError({ source: 'handled', area: 'documents', code: 'RECURRING_GENERATION_FAILED', method: 'GET' })
    }
  }

  // The atomic generation already enqueued delivery. Failed PDF/provider work is
  // retried by the ten-minute database scheduler without regenerating an invoice.
  let emailSent = 0
  try { emailSent = (await runInvoiceEmailOutbox({ deadline: deliveryDeadline })).sent }
  catch { logRuntimeError({ source: 'handled', area: 'email', code: 'EMAIL_SEND_FAILED', method: 'GET' }) }
  return NextResponse.json({ generated, skipped, failed, emailSent }, { status: failed ? 503 : 200 })
}
