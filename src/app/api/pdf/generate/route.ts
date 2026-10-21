import { NextResponse } from 'next/server'
import { logRuntimeError } from '@/lib/runtime-log'
import { calcTotals } from '@/lib/utils'
import { renderPdfFromHtml } from '@/lib/pdfBrowser'
import { prepareInvoiceDocument } from '@/lib/invoiceRender'
import { checkRateLimit, getClientIp } from '@/lib/rateLimit'
import { apiT, requestLocale } from '@/lib/apiLocale'
import { getCountry } from '@/lib/countries'
import type { InvoiceFormData } from '@/types'

// Puppeteer/Chromium potřebuje víc než výchozích 10s, hlavně na cold startu
export const maxDuration = 30

const RATE_LIMIT_MAX = 10
const RATE_LIMIT_WINDOW_MIN = 60

// Veřejný endpoint (generátor faktur zdarma bez registrace) — bez auth, ale s rate
// limitem (PDF render přes Puppeteer je drahá operace — bez limitu snadný DoS vektor)
// a základní validací vstupu, ať vadný request nespadne jako holý 500.
export async function POST(req: Request) {
  const t = await apiT(req)
  const ip = getClientIp(req)
  const allowed = await checkRateLimit('pdf_generate_requests', ip, RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MIN)
  if (!allowed) {
    return NextResponse.json({ error: t('tooManyRequests') }, { status: 429 })
  }

  let form: InvoiceFormData
  try {
    form = await req.json() as InvoiceFormData
  } catch {
    return NextResponse.json({ error: t('badRequest') }, { status: 400 })
  }

  if (!form?.sender_name || !form?.client_name || !Array.isArray(form.items) || form.items.length === 0) {
    return NextResponse.json({ error: t('invoiceIncomplete') }, { status: 400 })
  }
  if (form.items.length > 100) {
    return NextResponse.json({ error: t('tooManyItems') }, { status: 400 })
  }

  try {
    const { subtotal, vat_amount, total } = calcTotals(form.items, form.vat_payer, form.reverse_charge)

    // Fake Invoice shape (nic se neukládá do DB, jen pro render PDF)
    const invoice = {
      id: '',
      user_id: '',
      invoice_number: form.invoice_number,
      invoice_type: form.invoice_type ?? 'faktura',
      status: 'draft' as const,
      sender_name: form.sender_name,
      sender_address: form.sender_address || null,
      sender_city: form.sender_city || null,
      sender_zip: form.sender_zip || null,
      sender_country: form.sender_country,
      sender_ico: form.sender_ico || null,
      sender_dic: form.sender_dic || null,
      sender_bank: form.sender_bank || null,
      sender_iban: form.sender_iban || null,
      sender_email: form.sender_email || null,
      sender_phone: form.sender_phone || null,
      client_name: form.client_name,
      client_address: form.client_address || null,
      client_city: form.client_city || null,
      client_zip: form.client_zip || null,
      client_country: form.client_country,
      client_ico: form.client_ico || null,
      client_dic: form.client_dic || null,
      issue_date: form.issue_date,
      duzp: form.duzp || form.issue_date,
      due_date: form.due_date,
      variable_symbol: form.variable_symbol || form.invoice_number?.replace(/\D/g, ''),
      payment_method: form.payment_method ?? 'bank_transfer',
      currency: form.currency,
      vat_payer: form.vat_payer,
      reverse_charge: form.reverse_charge,
      subtotal,
      vat_amount,
      total,
      notes: form.notes || null,
      accent_color: form.accent_color || null,
      language: form.language ?? null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any

    const items = form.items.map((item, i) => ({
      id: String(i),
      invoice_id: '',
      position: i,
      description: item.description,
      quantity: item.quantity,
      unit: item.unit,
      unit_price: item.unit_price,
      vat_rate: item.vat_rate ?? getCountry(form.sender_country).vatRates[0],
      total: item.quantity * item.unit_price,
    }))

    const { html, fileName } = await prepareInvoiceDocument(invoice, items, requestLocale(req))
    const pdfBuffer = await renderPdfFromHtml(html)

    return new NextResponse(new Uint8Array(pdfBuffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${fileName}"`,
      },
    })
  } catch {
    logRuntimeError({ source: 'handled', area: 'documents', code: 'PDF_RENDER_FAILED', method: 'POST' })
    return NextResponse.json({ error: t('pdfFailed') }, { status: 500 })
  }
}
