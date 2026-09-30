import QRCode from 'qrcode'
import type { Invoice, InvoiceItem } from '@/types'
import type { Locale } from '@/lib/countries'
import { escapeHtml as esc, formatCurrency, formatDate } from '@/lib/utils'
import { buildQrPayload } from '@/lib/invoiceQr'
import { renderInvoiceHtml } from '@/lib/invoiceHtml'
import { getInvoiceDocContext, type InvoiceDocContext } from '@/lib/invoiceDoc'

// Faktura připravená k převodu do PDF: HTML v jazyce dokladu, QR platba podle země a název souboru.
export async function prepareInvoiceDocument(invoice: Invoice, items: InvoiceItem[], fallbackLocale: Locale) {
  const ctx = await getInvoiceDocContext(invoice, fallbackLocale)
  const qrPayload = buildQrPayload(invoice)
  const qrCode = qrPayload ? await QRCode.toDataURL(qrPayload, { width: 150, margin: 1 }) : undefined
  const html = renderInvoiceHtml({ invoice, items, qrCode, ctx })
  // Název souboru bez diakritiky a lomítek z čísla faktury (2026/042 → 2026-042)
  const fileName = `${ctx.t('fileName', { number: invoice.invoice_number.replace(/[\\/]/g, '-') })}.pdf`
  return { html, ctx, fileName }
}

// Odkaz na veřejnou fakturu v jazyce dokladu (čeština bez prefixu).
export function publicInvoiceUrl(token: string, locale: Locale): string {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? 'https://fakturo.online'
  return `${base}${locale === 'cs' ? '' : `/${locale}`}/f/${token}`
}

// Tělo e-mailu s fakturou (odeslání z appky i pravidelné faktury) v jazyce dokladu.
export function invoiceEmail(invoice: Invoice, ctx: InvoiceDocContext, recurring = false) {
  const { t, formatLocale } = ctx
  const subject = t('emailSubject', { number: invoice.invoice_number, sender: invoice.sender_name })
  const link = invoice.public_token ? publicInvoiceUrl(invoice.public_token, ctx.locale) : null
  const bodyHtml = `
    <h2 style="font-size:20px;font-weight:700;margin:0 0 8px;color:#0c0c0e">${esc(t('emailTitle', { number: invoice.invoice_number }))}</h2>
    <p style="color:#64748b;font-size:14px;margin:0 0 24px;line-height:1.55">
      ${esc(t('emailGreeting'))}<br/>
      ${esc(t(recurring ? 'emailIntroRecurring' : 'emailIntro', { sender: '§§SENDER§§' })).replace('§§SENDER§§', `<strong>${esc(invoice.sender_name)}</strong>`)}
    </p>
    <table style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:24px">
      <tr><td style="color:#64748b;padding:4px 0">${esc(t('emailInvoiceNumber'))}</td><td style="text-align:right;font-weight:600">${esc(invoice.invoice_number)}</td></tr>
      <tr><td style="color:#64748b;padding:4px 0">${esc(t('emailDueDate'))}</td><td style="text-align:right;font-weight:600">${esc(formatDate(invoice.due_date, formatLocale))}</td></tr>
      <tr><td style="color:#64748b;padding:4px 0">${esc(t('amountDue'))}</td><td style="text-align:right;font-weight:700;font-size:16px;color:#16a34a">${esc(formatCurrency(invoice.total, invoice.currency, formatLocale))}</td></tr>
    </table>
    ${link ? `
    <div style="text-align:center;margin:24px 0">
      <a href="${esc(link)}" style="display:inline-block;background:#16a34a;color:#fff;font-size:14px;font-weight:600;text-decoration:none;padding:12px 28px;border-radius:8px">
        ${esc(t('emailCta'))}
      </a>
      <p style="color:#94a3b8;font-size:11px;margin-top:8px">${esc(t('emailCtaHint'))}</p>
    </div>` : ''}
    <p style="color:#94a3b8;font-size:12px;margin:0">${esc(t('emailAttached'))}</p>
  `
  return { subject, bodyHtml }
}
