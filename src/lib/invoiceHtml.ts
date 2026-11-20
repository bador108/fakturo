import fs from 'fs'
import path from 'path'
import type { Invoice, InvoiceItem } from '@/types'
import { formatDate, formatCurrency, calcTotals } from '@/lib/utils'
import { fromCents, toCents, vatCentsFromBase } from '@/lib/moneyRound'
import type { InvoiceDocContext } from '@/lib/invoiceDoc'
import { isInvoiceLogoUrl } from '@/lib/logoSources'

// @react-pdf/renderer (fontkit 2.0.4) mělo neopravitelný bug v subsettingu — určité
// české znaky (ř,ž,ě,ů,í) se vykreslily poškozené i s korektním fontem. Puppeteer
// (skutečný prohlížeč) tenhle problém nemá, protože text vykresluje jako normální HTML.
let fontCache: { regular: string; bold: string } | null = null
function getFontDataUris() {
  if (fontCache) return fontCache
  const dir = path.join(process.cwd(), 'src/fonts')
  const regular = fs.readFileSync(path.join(dir, 'NotoSans-Regular.ttf')).toString('base64')
  const bold = fs.readFileSync(path.join(dir, 'NotoSans-Bold.ttf')).toString('base64')
  fontCache = {
    regular: `data:font/ttf;base64,${regular}`,
    bold: `data:font/ttf;base64,${bold}`,
  }
  return fontCache
}

const DEFAULT_ACCENT = '#0c0c0e'

function sanitizeColor(color: string | null | undefined): string {
  if (color && /^#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/.test(color)) return color
  return DEFAULT_ACCENT
}

function esc(v: unknown): string {
  if (v === null || v === undefined) return ''
  return String(v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

const INVOICE_TYPES = ['faktura', 'zalohova', 'opravny', 'nabidka', 'ddpp']
const PAYMENT_METHODS = ['bank_transfer', 'cash', 'card']

interface RenderOptions {
  invoice: Invoice
  items: InvoiceItem[]
  qrCode?: string
  // Jazyk, formát a popisky dokladu (lib/invoiceDoc) — texty jsou v překladech invoiceDoc.
  ctx: InvoiceDocContext
}

export function renderInvoiceHtml({ invoice, items, qrCode, ctx }: RenderOptions): string {
  const { regular, bold } = getFontDataUris()
  const { t, formatLocale } = ctx
  const currency = invoice.currency
  const money = (n: number) => formatCurrency(n, currency, formatLocale)
  const date = (iso: string) => formatDate(iso, formatLocale)
  const vat = t('vat')
  const type = INVOICE_TYPES.includes(invoice.invoice_type) ? invoice.invoice_type : 'faktura'
  // Neplátce DPH nevystavuje daňový doklad, takže se to v nadpisu nesmí objevit.
  const title = !invoice.vat_payer && (type === 'faktura' || type === 'opravny') ? t(`titlesNonPayer.${type}`) : t(`titles.${type}`)
  const paymentMethod = t(`payment.${PAYMENT_METHODS.includes(invoice.payment_method ?? '') ? invoice.payment_method : 'bank_transfer'}`)
  const senderIds = ctx.idLabels('sender')
  const clientIds = ctx.idLabels('client')
  // DUZP / datum plnění má smysl u plátců DPH a v Česku (tam se uvádí vždy)
  // Zálohová faktura a nabídka nejsou daňové doklady — žádné zdanitelné plnění, takže ani DUZP
  const showSupplyDate = (invoice.vat_payer || ctx.sender.code === 'CZ') && invoice.invoice_type !== 'zalohova' && invoice.invoice_type !== 'nabidka'
  const accent = sanitizeColor(invoice.accent_color)
  // Přenesená daňová povinnost: dodavatel daň nevyčísluje, takže ani sazbu u položek neuvádí —
  // místo ní je na dokladu povinné sdělení „daň odvede zákazník“ (§ 29 odst. 2 ZDPH, legalNotice níže).
  const showRateColumn = invoice.vat_payer && !invoice.reverse_charge
  const { vatBreakdown } = calcTotals(
    items.map(i => ({ description: i.description, quantity: i.quantity, unit: i.unit, unit_price: i.unit_price, vat_rate: i.vat_rate })),
    invoice.vat_payer,
    invoice.reverse_charge
  )

  const partyLines = (lines: (string | null | undefined)[]) =>
    lines.filter(Boolean).map(l => `<div class="party-line">${esc(l)}</div>`).join('')

  const senderCityLine = [invoice.sender_zip, invoice.sender_city].filter(Boolean).join(' ')
  const clientCityLine = [invoice.client_zip, invoice.client_city].filter(Boolean).join(' ')

  const itemRows = items.map((item, i) => `
    <tr class="${i % 2 === 1 ? 'alt' : ''}">
      <td class="col-desc">${esc(item.description)}</td>
      <td class="col-qty">${esc(item.quantity)}</td>
      <td class="col-unit">${esc(item.unit)}</td>
      <td class="col-price">${esc(money(item.unit_price))}</td>
      ${showRateColumn ? `<td class="col-vat">${esc(item.vat_rate)} %</td>` : ''}
    </tr>
  `).join('')

  const vatRows = (!invoice.vat_payer || invoice.reverse_charge)
    ? ''
    : vatBreakdown.map(b => `
      <div class="summary-total-row">
        <span>${esc(t('vatRow', { vat, rate: b.rate }))}</span>
        <span>${esc(money(b.vat))}</span>
      </div>
    `).join('')

  // Rozpad podle sazeb se hodí hlavně u faktur s víc sazbami zaráz — u jedné sazby
  // by jen zdvojoval řádky, co jsou už v totals.
  const recapTable = (invoice.vat_payer && !invoice.reverse_charge && vatBreakdown.length > 1) ? `
  <table class="recap-table">
    <thead>
      <tr><th>${esc(t('recapRate', { vat }))}</th><th>${esc(t('recapBase'))}</th><th>${esc(t('recapVat', { vat }))}</th><th>${esc(t('recapTotal'))}</th></tr>
    </thead>
    <tbody>
      ${vatBreakdown.map(b => `
      <tr>
        <td>${b.rate} %</td>
        <td>${esc(money(b.base))}</td>
        <td>${esc(money(b.vat))}</td>
        <td>${esc(money(b.total))}</td>
      </tr>`).join('')}
    </tbody>
  </table>` : ''

  // Faktura v cizí měně s českou DPH: základ a daň se uvádí i v Kč (§ 29 odst. 1 písm. i), § 4 odst. 5 ZDPH)
  // kurzem ČNB k DUZP. Základ se přepočte a zaokrouhlí na haléře, daň se spočítá z korunového základu
  // (§ 37 písm. a)) a celkem = základ + daň, takže každý řádek i součet v Kč sedí.
  const rate = Number(invoice.exchange_rate)
  const czkMoney = (n: number) => formatCurrency(n, 'CZK', formatLocale)
  const needsCzkRecap = currency !== 'CZK' && invoice.vat_payer && !invoice.reverse_charge
  const czkRows = needsCzkRecap && rate > 0
    ? vatBreakdown.map(b => {
      const base = toCents(b.base * rate)
      const vatCzk = vatCentsFromBase(base, b.rate)
      return { rate: b.rate, base, vat: vatCzk, total: base + vatCzk }
    })
    : []
  const czkSum = czkRows.reduce((acc, r) => ({ base: acc.base + r.base, vat: acc.vat + r.vat, total: acc.total + r.total }), { base: 0, vat: 0, total: 0 })
  const czkRecap = czkRows.length ? `
  <table class="recap-table">
    <thead>
      <tr><th colspan="4">${esc(t('czkRecap', { rate: new Intl.NumberFormat(formatLocale, { maximumFractionDigits: 3 }).format(rate), currency, date: date(invoice.duzp || invoice.issue_date) }))}</th></tr>
      <tr><th>${esc(t('recapRate', { vat }))}</th><th>${esc(t('recapBase'))}</th><th>${esc(t('recapVat', { vat }))}</th><th>${esc(t('recapTotal'))}</th></tr>
    </thead>
    <tbody>
      ${czkRows.map(r => `
      <tr>
        <td>${r.rate} %</td>
        <td>${esc(czkMoney(fromCents(r.base)))}</td>
        <td>${esc(czkMoney(fromCents(r.vat)))}</td>
        <td>${esc(czkMoney(fromCents(r.total)))}</td>
      </tr>`).join('')}
      ${czkRows.length > 1 ? `
      <tr class="recap-sum">
        <td>${esc(t('recapTotal'))}</td>
        <td>${esc(czkMoney(fromCents(czkSum.base)))}</td>
        <td>${esc(czkMoney(fromCents(czkSum.vat)))}</td>
        <td>${esc(czkMoney(fromCents(czkSum.total)))}</td>
      </tr>` : ''}
    </tbody>
  </table>`
    // Vystavený daňový doklad českého plátce bez kurzu by neměl DPH v Kč — radši to napíšeme, než to tiše vynechat.
    : (needsCzkRecap && ctx.sender.code === 'CZ' && invoice.status !== 'draft' && invoice.invoice_type !== 'nabidka' && invoice.invoice_type !== 'zalohova')
      ? `<p class="legal-notice czk-missing">${esc(t('czkRecapMissing', { currency, date: date(invoice.duzp || invoice.issue_date) }))}</p>`
      : ''

  // Opravný doklad uvádí původní fakturu a důvod opravy (§ 45 ZDPH), DDPP svou zálohovou fakturu
  const relatedLine = invoice.related_invoice_number && (type === 'opravny' || type === 'ddpp')
    ? `<div class="invoice-related">${esc(t(type === 'opravny' ? 'correctionOf' : 'ddppOf', { number: invoice.related_invoice_number }))}</div>`
    : ''
  const correctionNote = type === 'opravny' && invoice.correction_reason
    ? `<p class="legal-notice">${esc(t('correctionReason'))}: ${esc(invoice.correction_reason)}</p>`
    : ''

  // Souhrn jede pod tabulkou položek jako jeden světlý box rozdělený na sloupce —
  // platební údaje / mezisoučty / QR pohromadě, ať je jasné na první pohled kam a kolik poslat.
  const bankAccount = invoice.sender_iban || invoice.sender_bank || null
  const summaryCard = `
  <div class="summary-card">
    <div class="summary-col summary-payment">
      ${bankAccount ? `<div class="summary-item"><span class="summary-label">${esc(t('bankAccount'))}</span><span class="summary-value">${esc(bankAccount)}</span></div>` : ''}
      ${invoice.variable_symbol ? `<div class="summary-item"><span class="summary-label">${esc(t('reference'))}</span><span class="summary-value">${esc(invoice.variable_symbol)}</span></div>` : ''}
      <div class="summary-item"><span class="summary-label">${esc(t('paymentMethod'))}</span><span class="summary-value">${esc(paymentMethod)}</span></div>
    </div>
    <div class="summary-col summary-totals">
      ${invoice.vat_payer ? `<div class="summary-total-row"><span>${esc(t('vatBase', { vat }))}</span><span>${esc(money(invoice.subtotal))}</span></div>` : ''}
      ${vatRows}
      <div class="summary-grand"><span class="summary-grand-label">${esc(t('amountDue'))}</span><span class="summary-grand-value">${esc(money(invoice.total))}</span></div>
    </div>
    ${qrCode ? `
    <div class="summary-col summary-qr">
      <img src="${esc(qrCode)}" alt="${esc(t('qr'))}" />
      <span class="summary-qr-caption">${esc(t('qr'))}</span>
    </div>` : ''}
  </div>`

  const paymentTerms = `<p class="payment-terms">${esc(t('paymentTerms'))}</p>`

  // V USA DPH neexistuje, poznámku o neplátcovství tam nepíšeme.
  const legalNotice = !invoice.vat_payer
    ? (ctx.sender.code === 'US' ? '' : `<p class="legal-notice">${esc(ctx.vatExemptNote)}</p>`)
    : (invoice.reverse_charge
      ? `<p class="legal-notice">${esc(ctx.reverseChargeNote)}</p>`
      : '')

  const logoBlock = isInvoiceLogoUrl(invoice.sender_logo_url)
    ? `<img class="sender-logo" src="${esc(invoice.sender_logo_url)}" alt="${esc(invoice.sender_name)}" />`
    : ''

  return `<!doctype html>
<html lang="${ctx.locale}">
<head>
<meta charset="utf-8" />
<meta name="format-detection" content="telephone=no, email=no, address=no" />
<style>
  @font-face { font-family: 'Noto Sans'; src: url(${regular}) format('truetype'); font-weight: 400; }
  @font-face { font-family: 'Noto Sans'; src: url(${bold}) format('truetype'); font-weight: 700; }

  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: 'Noto Sans', sans-serif;
    font-size: 9.5pt;
    color: #18181B;
    background: #ffffff;
    padding: 48px;
  }
  .header { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 36px; }
  .header-left { display: flex; align-items: center; gap: 14px; }
  .sender-logo { height: 48px; max-width: 140px; object-fit: contain; }
  .sender-name { font-size: 19pt; font-weight: 700; color: ${accent}; letter-spacing: -0.2px; margin: 0; }
  .invoice-label { font-size: 10.5pt; font-weight: 700; color: ${accent}; margin-top: 4px; text-transform: uppercase; letter-spacing: 0.8px; }
  .invoice-number { font-size: 12pt; color: #71717A; margin-top: 1px; }
  .invoice-related { font-size: 9pt; color: #52525B; margin-top: 3px; }
  .meta-block { text-align: right; }
  .meta-row { display: flex; gap: 14px; margin-top: 6px; justify-content: flex-end; flex-wrap: wrap; }
  .meta-item { display: flex; flex-direction: column; gap: 2px; }
  .meta-label { font-size: 7.5pt; color: #71717A; text-transform: uppercase; letter-spacing: 0.5px; }
  .meta-value { font-size: 9.5pt; font-weight: 700; }
  .meta-value.accent { color: ${accent}; }

  .parties { display: flex; gap: 24px; margin-bottom: 32px; }
  .party-box { flex: 1; background: #FAFAFA; border-radius: 6px; padding: 16px 18px; }
  .party-title { font-size: 7.5pt; color: #71717A; text-transform: uppercase; letter-spacing: 0.6px; margin-bottom: 6px; }
  .party-name { font-size: 11.5pt; font-weight: 700; color: ${accent}; margin-bottom: 4px; }
  .party-line { font-size: 9.5pt; color: #71717A; line-height: 1.5; }

  .summary-card { display: flex; align-items: stretch; background: #FAFAFA; border: 1px solid #ECECEF; border-radius: 8px; margin-bottom: 10px; overflow: hidden; }
  .summary-col { padding: 18px 22px; display: flex; flex-direction: column; justify-content: center; gap: 8px; }
  .summary-col + .summary-col { border-left: 1px solid #E4E4E7; }
  .summary-payment { flex: 1.1; }
  .summary-totals { flex: 1; gap: 4px; }
  .summary-item { display: flex; flex-direction: column; gap: 2px; }
  .summary-label { font-size: 7.5pt; color: #71717A; text-transform: uppercase; letter-spacing: 0.5px; }
  .summary-value { font-size: 10pt; font-weight: 700; color: #18181B; }
  .summary-total-row { display: flex; justify-content: space-between; gap: 16px; font-size: 8.5pt; color: #71717A; }
  .summary-grand { display: flex; justify-content: space-between; align-items: baseline; gap: 16px; margin-top: 6px; padding-top: 8px; border-top: 1px solid #E4E4E7; }
  .summary-grand-label { font-size: 9pt; font-weight: 700; color: #18181B; text-transform: uppercase; letter-spacing: 0.5px; }
  .summary-grand-value { font-size: 15pt; font-weight: 700; color: ${accent}; }
  .summary-qr { flex: 0 0 auto; align-items: center; gap: 4px; }
  .summary-qr img { width: 84px; height: 84px; display: block; }
  .summary-qr-caption { font-size: 6.5pt; color: #71717A; text-transform: uppercase; letter-spacing: 0.4px; text-align: center; }

  .payment-terms { font-size: 8pt; color: #A1A1AA; margin: 0 0 24px; }

  .recap-table { width: 100%; border-collapse: collapse; margin: 4px 0 20px; }
  .recap-table th { font-size: 7.5pt; color: #71717A; text-transform: uppercase; letter-spacing: 0.5px; text-align: right; padding: 4px 0 6px; border-bottom: 1px solid #E4E4E7; }
  .recap-table th:first-child { text-align: left; }
  .recap-table td { font-size: 9pt; padding: 5px 0; text-align: right; border-bottom: 1px solid #F4F4F5; }
  .recap-table td:first-child { text-align: left; font-weight: 600; }
  .recap-table tr.recap-sum td { font-weight: 600; border-bottom: none; border-top: 1px solid #E4E4E7; }

  table { width: 100%; border-collapse: collapse; margin-bottom: 22px; }
  thead tr { background: ${accent}; }
  thead th { color: #fff; font-size: 8.5pt; font-weight: 700; padding: 7px 10px; text-align: left; }
  tbody td { font-size: 9.5pt; padding: 7px 10px; border-bottom: 1px solid #E4E4E7; }
  tbody tr.alt { background: #F4F4F5; }
  .col-qty, .col-price, .col-vat { text-align: right; white-space: nowrap; }
  .col-unit { text-align: center; }

  .legal-notice { font-size: 8.5pt; color: #B45309; margin-bottom: 20px; }

  .notes-box { background: #FAFAFA; border-radius: 6px; padding: 12px; margin-bottom: 24px; }
  .notes-label { font-size: 7.5pt; color: #71717A; text-transform: uppercase; letter-spacing: 0.6px; margin-bottom: 4px; }
  .notes-text { font-size: 9.5pt; line-height: 1.6; white-space: pre-wrap; }

  .footer { border-top: 1px solid #E4E4E7; padding-top: 14px; margin-top: 8px; }
  .footer-thanks { font-size: 9.5pt; font-weight: 700; color: #18181B; margin: 0 0 4px; }
  .footer-meta { display: flex; justify-content: space-between; font-size: 8.5pt; color: #71717A; }
  .footer-registry { font-size: 7.5pt; color: #A1A1AA; margin: 8px 0 0; line-height: 1.5; }
</style>
</head>
<body>

  <div class="header">
    <div class="header-left">
      ${logoBlock}
      <div>
        <p class="sender-name">${esc(invoice.sender_name)}</p>
        <div class="invoice-label">${esc(title)}</div>
        <div class="invoice-number">${esc(t('numberPrefix', { number: invoice.invoice_number }))}</div>
        ${relatedLine}
      </div>
    </div>
    <div class="meta-block">
      <div class="meta-row">
        <div class="meta-item"><span class="meta-label">${esc(t('issued'))}</span><span class="meta-value">${esc(date(invoice.issue_date))}</span></div>
        ${showSupplyDate ? `<div class="meta-item"><span class="meta-label">${esc(t('supplyDate'))}</span><span class="meta-value">${esc(date(invoice.duzp || invoice.issue_date))}</span></div>` : ''}
        <div class="meta-item"><span class="meta-label">${esc(t('due'))}</span><span class="meta-value accent">${esc(date(invoice.due_date))}</span></div>
      </div>
    </div>
  </div>

  <div class="parties">
    <div class="party-box">
      <div class="party-title">${esc(t('supplier'))}</div>
      <div class="party-name">${esc(invoice.sender_name)}</div>
      ${partyLines([invoice.sender_address, senderCityLine || null, invoice.sender_ico ? `${senderIds.company}: ${invoice.sender_ico}` : null, invoice.sender_dic ? `${senderIds.vat ?? t('vatId')}: ${invoice.sender_dic}` : null, invoice.sender_email, invoice.sender_web, invoice.sender_phone])}
    </div>
    <div class="party-box">
      <div class="party-title">${esc(t('customer'))}</div>
      <div class="party-name">${esc(invoice.client_name)}</div>
      ${partyLines([invoice.client_address, clientCityLine || null, invoice.client_ico ? `${clientIds.company}: ${invoice.client_ico}` : null, invoice.client_dic ? `${clientIds.vat ?? t('vatId')}: ${invoice.client_dic}` : null])}
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th class="col-desc">${esc(t('colDescription'))}</th>
        <th class="col-qty">${esc(t('colQty'))}</th>
        <th class="col-unit">${esc(t('colUnit'))}</th>
        <th class="col-price">${esc(t('colPrice'))}</th>
        ${showRateColumn ? `<th class="col-vat">${esc(vat)}</th>` : ''}
      </tr>
    </thead>
    <tbody>
      ${itemRows}
    </tbody>
  </table>

  ${summaryCard}

  ${paymentTerms}

  ${recapTable}

  ${czkRecap}

  ${legalNotice}

  ${correctionNote}

  ${invoice.notes ? `
  <div class="notes-box">
    <div class="notes-label">${esc(t('notes'))}</div>
    <div class="notes-text">${esc(invoice.notes)}</div>
  </div>` : ''}

  <div class="footer">
    <p class="footer-thanks">${esc(t('thanks'))}</p>
    <div class="footer-meta">
      <span>${esc(t('footerNumber', { number: invoice.invoice_number }))}</span>
      <span>${esc(t('footerIssued', { date: date(invoice.issue_date) }))}</span>
    </div>
    ${invoice.sender_business_registry ? `<p class="footer-registry">${esc(invoice.sender_name)}, ${esc(invoice.sender_business_registry)}</p>` : ''}
  </div>

</body>
</html>`
}
