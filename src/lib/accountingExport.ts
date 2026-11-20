import { randomUUID } from 'node:crypto'
import { zipSync, strToU8 } from 'fflate'
import { calcTotals, lineAmount } from '@/lib/utils'
import { roundMoney } from '@/lib/moneyRound'
import type { Invoice, InvoiceItem } from '@/types'

// Exporty vystavených faktur do účetních programů mimo Pohodu:
// ISDOC (český standard — Money, ABRA, Helios, Vario, Pohoda, iDoklad), UBL 2.1 / Peppol BIS 3.0
// (evropský standard — Exact, Visma, e-conomic, Fortnox…), Xero CSV a QuickBooks CSV.
export type ExportInvoice = Invoice & { invoice_items: InvoiceItem[] }
export const ACCOUNTING_FORMATS = ['isdoc', 'ubl', 'xero', 'quickbooks'] as const
export type AccountingFormat = (typeof ACCOUNTING_FORMATS)[number]

const xml = (s: unknown) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
// Zaokrouhlení na haléře bez chyby plovoucí čárky (1,005 → 1,01, ne 1,00)
const money = (n: number) => roundMoney(n).toFixed(2)
const day = (d?: string | null) => (d ?? '').slice(0, 10)
const countryName = (code: string) => {
  try { return new Intl.DisplayNames(['cs'], { type: 'region' }).of(code) ?? code } catch { return code }
}
// Řádek zaokrouhlený na haléře stejně jako v calcTotals — součet řádků pak sedí se základem dokladu
const lineBase = (i: InvoiceItem) => lineAmount(i)
const lineRate = (inv: Invoice, i: InvoiceItem) => (inv.vat_payer && !inv.reverse_charge ? i.vat_rate ?? 21 : 0)
const fileName = (inv: Invoice) => inv.invoice_number.replace(/[^\w.-]+/g, '_')

// ---------- ISDOC 6.0.2 (pořadí elementů podle isdoc-invoice-6.0.2.xsd) ----------
// ponytail: faktura v cizí měně jde jako LocalCurrencyCode = její měna bez přepočtu na Kč (kurz faktura neukládá)

function isdocParty(name: string, ico?: string, dic?: string, street?: string, city?: string, zip?: string, country?: string): string {
  const code = (country || 'CZ').toUpperCase()
  return `<Party><PartyIdentification><ID>${xml(ico)}</ID></PartyIdentification><PartyName><Name>${xml(name)}</Name></PartyName>`
    + `<PostalAddress><StreetName>${xml(street)}</StreetName><BuildingNumber></BuildingNumber><CityName>${xml(city)}</CityName><PostalZone>${xml(zip)}</PostalZone>`
    + `<Country><IdentificationCode>${code}</IdentificationCode><Name>${xml(countryName(code))}</Name></Country></PostalAddress>`
    + (dic ? `<PartyTaxScheme><CompanyID>${xml(dic)}</CompanyID><TaxScheme>VAT</TaxScheme></PartyTaxScheme>` : '')
    + '</Party>'
}

export function isdocXml(inv: ExportInvoice): string {
  const { subtotal, vat_amount, total, vatBreakdown } = calcTotals(inv.invoice_items, inv.vat_payer, inv.reverse_charge)
  const lines = inv.invoice_items.map((i, n) => {
    const base = lineBase(i), rate = lineRate(inv, i), vat = (base * rate) / 100
    return `<InvoiceLine><ID>${n + 1}</ID><InvoicedQuantity unitCode="${xml(i.unit)}">${Number(i.quantity) || 0}</InvoicedQuantity>`
      + `<LineExtensionAmount>${money(base)}</LineExtensionAmount><LineExtensionAmountTaxInclusive>${money(base + vat)}</LineExtensionAmountTaxInclusive>`
      + `<LineExtensionTaxAmount>${money(vat)}</LineExtensionTaxAmount><UnitPrice>${money(Number(i.unit_price) || 0)}</UnitPrice>`
      + `<UnitPriceTaxInclusive>${money((Number(i.unit_price) || 0) * (1 + rate / 100))}</UnitPriceTaxInclusive>`
      + `<ClassifiedTaxCategory><Percent>${rate}</Percent><VATCalculationMethod>0</VATCalculationMethod></ClassifiedTaxCategory>`
      + `<Item><Description>${xml(i.description)}</Description></Item></InvoiceLine>`
  }).join('')
  const subtotals = vatBreakdown.map(b => {
    const rate = inv.vat_payer && !inv.reverse_charge ? b.rate : 0
    return `<TaxSubTotal><TaxableAmount>${money(b.base)}</TaxableAmount><TaxAmount>${money(b.vat)}</TaxAmount><TaxInclusiveAmount>${money(b.total)}</TaxInclusiveAmount>`
      + '<AlreadyClaimedTaxableAmount>0</AlreadyClaimedTaxableAmount><AlreadyClaimedTaxAmount>0</AlreadyClaimedTaxAmount><AlreadyClaimedTaxInclusiveAmount>0</AlreadyClaimedTaxInclusiveAmount>'
      + `<DifferenceTaxableAmount>${money(b.base)}</DifferenceTaxableAmount><DifferenceTaxAmount>${money(b.vat)}</DifferenceTaxAmount><DifferenceTaxInclusiveAmount>${money(b.total)}</DifferenceTaxInclusiveAmount>`
      + `<TaxCategory><Percent>${rate}</Percent></TaxCategory></TaxSubTotal>`
  }).join('')
  const [account, bankCode] = (inv.sender_bank ?? '').split('/').map(s => s.trim())
  const payment = account || inv.sender_iban
    ? `<PaymentMeans><Payment><PaidAmount>${money(total)}</PaidAmount><PaymentMeansCode>42</PaymentMeansCode><Details>`
      + `<PaymentDueDate>${day(inv.due_date)}</PaymentDueDate><ID>${xml(account)}</ID><BankCode>${xml(bankCode)}</BankCode><Name></Name>`
      + `<IBAN>${xml(inv.sender_iban)}</IBAN><BIC></BIC>${inv.variable_symbol ? `<VariableSymbol>${xml(inv.variable_symbol)}</VariableSymbol>` : ''}</Details></Payment></PaymentMeans>`
    : ''

  return '<?xml version="1.0" encoding="UTF-8"?>\n'
    + '<Invoice xmlns="http://isdoc.cz/namespace/2013" version="6.0.2">'
    + `<DocumentType>${inv.invoice_type === 'opravny' ? 2 : inv.invoice_type === 'ddpp' ? 5 : 1}</DocumentType><ID>${xml(inv.invoice_number)}</ID><UUID>${randomUUID().toUpperCase()}</UUID>`
    + `<IssuingSystem>Fakturo</IssuingSystem><IssueDate>${day(inv.issue_date)}</IssueDate><TaxPointDate>${day(inv.duzp || inv.issue_date)}</TaxPointDate>`
    + `<VATApplicable>${inv.vat_payer ? 'true' : 'false'}</VATApplicable><ElectronicPossibilityAgreementReference></ElectronicPossibilityAgreementReference>`
    + `${inv.notes ? `<Note>${xml(inv.notes)}</Note>` : ''}<LocalCurrencyCode>${xml(inv.currency)}</LocalCurrencyCode><CurrRate>1</CurrRate><RefCurrRate>1</RefCurrRate>`
    + `<AccountingSupplierParty>${isdocParty(inv.sender_name, inv.sender_ico, inv.sender_dic, inv.sender_address, inv.sender_city, inv.sender_zip, inv.sender_country)}</AccountingSupplierParty>`
    + `<AccountingCustomerParty>${isdocParty(inv.client_name, inv.client_ico, inv.client_dic, inv.client_address, inv.client_city, inv.client_zip, inv.client_country)}</AccountingCustomerParty>`
    + `<InvoiceLines>${lines}</InvoiceLines><TaxTotal>${subtotals}<TaxAmount>${money(vat_amount)}</TaxAmount></TaxTotal>`
    + `<LegalMonetaryTotal><TaxExclusiveAmount>${money(subtotal)}</TaxExclusiveAmount><TaxInclusiveAmount>${money(total)}</TaxInclusiveAmount>`
    + '<AlreadyClaimedTaxExclusiveAmount>0</AlreadyClaimedTaxExclusiveAmount><AlreadyClaimedTaxInclusiveAmount>0</AlreadyClaimedTaxInclusiveAmount>'
    + `<DifferenceTaxExclusiveAmount>${money(subtotal)}</DifferenceTaxExclusiveAmount><DifferenceTaxInclusiveAmount>${money(total)}</DifferenceTaxInclusiveAmount>`
    + `<PaidDepositsAmount>0</PaidDepositsAmount><PayableAmount>${money(total)}</PayableAmount></LegalMonetaryTotal>${payment}</Invoice>`
}

// ---------- UBL 2.1, Peppol BIS Billing 3.0 ----------

// Jednotky z faktury → kódy UN/ECE Rec 20, které UBL vyžaduje
const UNIT_CODES: Record<string, string> = {
  ks: 'H87', pcs: 'H87', hod: 'HUR', h: 'HUR', hr: 'HUR', hours: 'HUR', den: 'DAY', dní: 'DAY', day: 'DAY', days: 'DAY',
  měs: 'MON', month: 'MON', m: 'MTR', m2: 'MTK', 'm²': 'MTK', m3: 'MTQ', kg: 'KGM', l: 'LTR', km: 'KMT',
}

function ublTaxCategory(inv: Invoice, rate: number): { id: string; percent: string; reason: string } {
  if (!inv.vat_payer) return { id: 'O', percent: '', reason: '<cbc:TaxExemptionReason>Not subject to VAT</cbc:TaxExemptionReason>' }
  if (inv.reverse_charge) return { id: 'AE', percent: '<cbc:Percent>0</cbc:Percent>', reason: '<cbc:TaxExemptionReason>Reverse charge</cbc:TaxExemptionReason>' }
  if (rate === 0) return { id: 'E', percent: '<cbc:Percent>0</cbc:Percent>', reason: '<cbc:TaxExemptionReason>Exempt</cbc:TaxExemptionReason>' }
  return { id: 'S', percent: `<cbc:Percent>${rate}</cbc:Percent>`, reason: '' }
}

function ublParty(name: string, ico?: string, dic?: string, street?: string, city?: string, zip?: string, country?: string, email?: string): string {
  const endpoint = email ? `<cbc:EndpointID schemeID="EM">${xml(email)}</cbc:EndpointID>` : ''
  return `<cac:Party>${endpoint}<cac:PartyName><cbc:Name>${xml(name)}</cbc:Name></cac:PartyName>`
    + `<cac:PostalAddress><cbc:StreetName>${xml(street)}</cbc:StreetName><cbc:CityName>${xml(city)}</cbc:CityName><cbc:PostalZone>${xml(zip)}</cbc:PostalZone>`
    + `<cac:Country><cbc:IdentificationCode>${xml((country || 'CZ').toUpperCase())}</cbc:IdentificationCode></cac:Country></cac:PostalAddress>`
    + (dic ? `<cac:PartyTaxScheme><cbc:CompanyID>${xml(dic)}</cbc:CompanyID><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:PartyTaxScheme>` : '')
    + `<cac:PartyLegalEntity><cbc:RegistrationName>${xml(name)}</cbc:RegistrationName>${ico ? `<cbc:CompanyID>${xml(ico)}</cbc:CompanyID>` : ''}</cac:PartyLegalEntity>`
    + (email ? `<cac:Contact><cbc:ElectronicMail>${xml(email)}</cbc:ElectronicMail></cac:Contact>` : '')
    + '</cac:Party>'
}

export function ublXml(inv: ExportInvoice): string {
  const cur = xml(inv.currency)
  const amt = (tag: string, n: number) => `<cbc:${tag} currencyID="${cur}">${money(n)}</cbc:${tag}>`
  const { subtotal, vat_amount, total, vatBreakdown } = calcTotals(inv.invoice_items, inv.vat_payer, inv.reverse_charge)
  const taxCat = (rate: number) => {
    const c = ublTaxCategory(inv, rate)
    return { open: `<cbc:ID>${c.id}</cbc:ID>${c.percent}`, reason: c.reason }
  }
  const subtotals = vatBreakdown.map(b => {
    const c = taxCat(b.rate)
    return `<cac:TaxSubtotal>${amt('TaxableAmount', b.base)}${amt('TaxAmount', b.vat)}<cac:TaxCategory>${c.open}${c.reason}<cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:TaxCategory></cac:TaxSubtotal>`
  }).join('')
  const lines = inv.invoice_items.map((i, n) => {
    const unit = UNIT_CODES[(i.unit ?? '').toLowerCase()] ?? 'C62'
    return `<cac:InvoiceLine><cbc:ID>${n + 1}</cbc:ID><cbc:InvoicedQuantity unitCode="${unit}">${Number(i.quantity) || 0}</cbc:InvoicedQuantity>${amt('LineExtensionAmount', lineBase(i))}`
      + `<cac:Item><cbc:Name>${xml(i.description)}</cbc:Name><cac:ClassifiedTaxCategory>${taxCat(i.vat_rate ?? 21).open}<cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:ClassifiedTaxCategory></cac:Item>`
      + `<cac:Price>${amt('PriceAmount', Number(i.unit_price) || 0)}</cac:Price></cac:InvoiceLine>`
  }).join('')
  const payment = inv.sender_iban
    ? `<cac:PaymentMeans><cbc:PaymentMeansCode>58</cbc:PaymentMeansCode>${inv.variable_symbol ? `<cbc:PaymentID>${xml(inv.variable_symbol)}</cbc:PaymentID>` : ''}<cac:PayeeFinancialAccount><cbc:ID>${xml(inv.sender_iban.replace(/\s+/g, ''))}</cbc:ID></cac:PayeeFinancialAccount></cac:PaymentMeans>`
    : ''

  return '<?xml version="1.0" encoding="UTF-8"?>\n'
    + '<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">'
    + '<cbc:CustomizationID>urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0</cbc:CustomizationID>'
    + '<cbc:ProfileID>urn:fdc:peppol.eu:2017:poacc:billing:01:1.0</cbc:ProfileID>'
    + `<cbc:ID>${xml(inv.invoice_number)}</cbc:ID><cbc:IssueDate>${day(inv.issue_date)}</cbc:IssueDate><cbc:DueDate>${day(inv.due_date)}</cbc:DueDate>`
    + `<cbc:InvoiceTypeCode>380</cbc:InvoiceTypeCode>${inv.notes ? `<cbc:Note>${xml(inv.notes)}</cbc:Note>` : ''}`
    + `<cbc:TaxPointDate>${day(inv.duzp || inv.issue_date)}</cbc:TaxPointDate><cbc:DocumentCurrencyCode>${cur}</cbc:DocumentCurrencyCode>`
    + `<cbc:BuyerReference>${xml(inv.variable_symbol || inv.invoice_number)}</cbc:BuyerReference>`
    + `<cac:AccountingSupplierParty>${ublParty(inv.sender_name, inv.sender_ico, inv.sender_dic, inv.sender_address, inv.sender_city, inv.sender_zip, inv.sender_country, inv.sender_email)}</cac:AccountingSupplierParty>`
    + `<cac:AccountingCustomerParty>${ublParty(inv.client_name, inv.client_ico, inv.client_dic, inv.client_address, inv.client_city, inv.client_zip, inv.client_country, inv.client_email)}</cac:AccountingCustomerParty>`
    + `${payment}<cac:TaxTotal>${amt('TaxAmount', vat_amount)}${subtotals}</cac:TaxTotal>`
    + `<cac:LegalMonetaryTotal>${amt('LineExtensionAmount', subtotal)}${amt('TaxExclusiveAmount', subtotal)}${amt('TaxInclusiveAmount', total)}${amt('PayableAmount', total)}</cac:LegalMonetaryTotal>`
    + `${lines}</Invoice>`
}

// ---------- CSV pro Xero a QuickBooks (jeden řádek na položku) ----------

const csvCell = (v: unknown) => {
  let s = String(v ?? '')
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
const toCsv = (rows: unknown[][]) => rows.map(r => r.map(csvCell).join(',')).join('\r\n') + '\r\n'

// Xero i QuickBooks čtou datum ve formátu regionu účtu — USA měsíc/den, jinde den/měsíc
const regionDate = (iso: string, us: boolean) => {
  const [y, m, d] = day(iso).split('-')
  return us ? `${m}/${d}/${y}` : `${d}/${m}/${y}`
}

export function xeroCsv(invoices: ExportInvoice[], us: boolean): string {
  const header = ['*ContactName', 'EmailAddress', 'POAddressLine1', 'POCity', 'POPostalCode', 'POCountry', '*InvoiceNumber', 'Reference',
    '*InvoiceDate', '*DueDate', '*Description', '*Quantity', '*UnitAmount', '*AccountCode', '*TaxType', 'Currency']
  const rows = invoices.flatMap(inv => inv.invoice_items.map(i => [
    inv.client_name, inv.client_email, inv.client_address, inv.client_city, inv.client_zip, inv.client_country, inv.invoice_number,
    inv.variable_symbol, regionDate(inv.issue_date, us), regionDate(inv.due_date, us), i.description, i.quantity, i.unit_price,
    // 200 = výchozí účet tržeb v Xero; daňovou sazbu doplní Xero podle účtu, jde změnit při importu
    '200', '', inv.currency,
  ]))
  return toCsv([header, ...rows])
}

export function quickbooksCsv(invoices: ExportInvoice[], us: boolean): string {
  const header = ['InvoiceNo', 'Customer', 'InvoiceDate', 'DueDate', 'Memo', 'Item(Product/Service)', 'ItemDescription', 'ItemQuantity', 'ItemRate', 'ItemAmount', 'Currency']
  const rows = invoices.flatMap(inv => inv.invoice_items.map(i => [
    inv.invoice_number, inv.client_name, regionDate(inv.issue_date, us), regionDate(inv.due_date, us), inv.notes,
    'Services', i.description, i.quantity, i.unit_price, money(lineBase(i)), inv.currency,
  ]))
  return toCsv([header, ...rows])
}

/** Soubor ke stažení pro daný formát: XML formáty jako ZIP (soubor na fakturu), CSV jako jeden soubor. */
export function buildAccountingExport(format: AccountingFormat, invoices: ExportInvoice[], us: boolean): { body: Uint8Array<ArrayBuffer> | string; type: string; ext: string } {
  if (format === 'xero') return { body: '﻿' + xeroCsv(invoices, us), type: 'text/csv; charset=utf-8', ext: 'csv' }
  if (format === 'quickbooks') return { body: '﻿' + quickbooksCsv(invoices, us), type: 'text/csv; charset=utf-8', ext: 'csv' }
  const build = format === 'isdoc' ? isdocXml : ublXml
  const ext = format === 'isdoc' ? 'isdoc' : 'xml'
  const files = Object.fromEntries(invoices.map(inv => [`${fileName(inv)}.${ext}`, strToU8(build(inv))]))
  return { body: new Uint8Array(zipSync(files)), type: 'application/zip', ext: 'zip' }
}
