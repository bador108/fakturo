import type { ImportInvoice, ImportItem, ImportSender } from './types'
import { cleanDic, cleanIco, cleanText, parseDate, parseNumber, snapVatRate } from './parse-utils'

// ISDOC (isdoc.cz) — český standard elektronické faktury. Exportuje ho Fakturoid (hromadně v ZIPu),
// Money S3, Pohoda i iDoklad u jednotlivých faktur. Parsuje se v prohlížeči přes DOMParser;
// elementy hledáme podle localName, ať nezáleží na prefixu jmenného prostoru.

const SUPPORTED_CURRENCIES = ['CZK', 'EUR', 'USD']

const kids = (el: Element | null | undefined, name: string) =>
  el ? Array.from(el.children).filter(c => c.localName === name) : []
const kid = (el: Element | null | undefined, name: string) => kids(el, name)[0] ?? null
const at = (el: Element | null | undefined, ...path: string[]) =>
  path.reduce<Element | null>((e, n) => kid(e, n), el ?? null)
const txt = (el: Element | null | undefined, ...path: string[]) => at(el, ...path)?.textContent?.trim() || undefined

function party(wrapper: Element | null): ImportSender | null {
  const p = kid(wrapper, 'Party')
  if (!p) return null
  const addr = kid(p, 'PostalAddress')
  const street = [txt(addr, 'StreetName'), txt(addr, 'BuildingNumber')].filter(Boolean).join(' ')
  const dic = kids(p, 'PartyTaxScheme').map(t => txt(t, 'CompanyID')).find(Boolean)
  const name = txt(p, 'PartyName', 'Name') ?? txt(p, 'Contact', 'Name')
  if (!name) return null
  return {
    name: cleanText(name, 200)!,
    ico: cleanIco(txt(p, 'PartyIdentification', 'ID')),
    dic: cleanDic(dic),
    email: cleanText(txt(p, 'Contact', 'ElectronicMail'), 200),
    phone: cleanText(txt(p, 'Contact', 'Telephone'), 50),
    address: cleanText(street, 200),
    city: cleanText(txt(addr, 'CityName'), 100),
    zip: cleanText(txt(addr, 'PostalZone'), 20),
    country: cleanText(txt(addr, 'Country', 'IdentificationCode'), 2)?.toUpperCase(),
  }
}

function invoiceType(code: string | undefined): ImportInvoice['invoice_type'] {
  if (code === '4') return 'zalohova'
  if (code === '2' || code === '3') return 'opravny'
  return 'faktura'
}

export function isIsdocXml(xml: string): boolean {
  return /<([\w-]+:)?Invoice[\s>]/.test(xml) && /isdoc/i.test(xml)
}

export function parseIsdoc(xml: string): ImportInvoice | null {
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  const root = doc.documentElement
  if (!root || root.localName !== 'Invoice' || doc.getElementsByTagName('parsererror').length) return null

  const number = cleanText(txt(root, 'ID'), 60)
  const issue = parseDate(txt(root, 'IssueDate'))
  if (!number || !issue) return null

  const local = (txt(root, 'LocalCurrencyCode') ?? 'CZK').toUpperCase()
  const foreign = txt(root, 'ForeignCurrencyCode')?.toUpperCase()
  const rate = parseNumber(txt(root, 'CurrRate'))
  // Cizí měnu převezmeme, jen když ji Fakturo umí; jinak zůstanou částky v místní měně.
  const useForeign = !!foreign && foreign !== local && SUPPORTED_CURRENCIES.includes(foreign)
  const amount = (el: Element | null, name: string): number | null => {
    if (!useForeign) return parseNumber(txt(el, name))
    const curr = parseNumber(txt(el, `${name}Curr`))
    if (curr != null) return curr
    const base = parseNumber(txt(el, name))
    return base != null && rate ? Math.round((base / rate) * 100) / 100 : base
  }

  const vatPayer = txt(root, 'VATApplicable') !== 'false'
  const items: ImportItem[] = kids(kid(root, 'InvoiceLines'), 'InvoiceLine').map(line => {
    const qtyRaw = parseNumber(txt(line, 'InvoicedQuantity'))
    const quantity = qtyRaw && qtyRaw !== 0 ? qtyRaw : 1
    const base = amount(line, 'LineExtensionAmount') ?? 0
    const unitPrice = useForeign ? base / quantity : parseNumber(txt(line, 'UnitPrice')) ?? base / quantity
    return {
      description: cleanText(txt(line, 'Item', 'Description') ?? txt(line, 'Note'), 500) ?? 'Položka',
      quantity,
      unit: cleanText(at(line, 'InvoicedQuantity')?.getAttribute('unitCode'), 20),
      unit_price: Math.round(unitPrice * 10000) / 10000,
      vat_rate: vatPayer ? snapVatRate(parseNumber(txt(line, 'ClassifiedTaxCategory', 'Percent'))) : 0,
    }
  })

  const totals = kid(root, 'LegalMonetaryTotal')
  const subtotal = amount(totals, 'TaxExclusiveAmount')
  const total = amount(totals, 'TaxInclusiveAmount')
  const payable = amount(totals, 'PayableAmount')

  const details = kids(kid(root, 'PaymentMeans'), 'Payment').map(p => kid(p, 'Details')).find(Boolean) ?? null
  const account = [txt(details, 'ID'), txt(details, 'BankCode')].filter(Boolean).join('/')

  const sender = party(kid(root, 'AccountingSupplierParty'))
  const client = party(kid(root, 'AccountingCustomerParty')) ?? party(kid(root, 'BuyerCustomerParty'))

  return {
    invoice_number: number,
    invoice_type: invoiceType(txt(root, 'DocumentType')),
    issue_date: issue,
    due_date: parseDate(txt(details, 'PaymentDueDate')) ?? issue,
    duzp: parseDate(txt(root, 'TaxPointDate')) ?? undefined,
    currency: useForeign ? foreign! : local,
    vat_payer: vatPayer,
    variable_symbol: cleanText(txt(details, 'VariableSymbol'), 20),
    notes: cleanText(txt(root, 'Note'), 1000),
    sender: sender ? { ...sender, bank: cleanText(account, 60), iban: cleanText(txt(details, 'IBAN'), 40) } : undefined,
    client: client ?? { name: 'Neznámý odběratel' },
    items: items.length ? items : [{ description: 'Položka', quantity: 1, unit_price: subtotal ?? total ?? 0, vat_rate: 0 }],
    subtotal: subtotal ?? undefined,
    vat_amount: subtotal != null && total != null ? Math.round((total - subtotal) * 100) / 100 : undefined,
    total: total ?? undefined,
    // Doplatek 0 u nenulové faktury = uhrazeno (typicky zálohou); jinak stav úhrady ISDOC neuvádí.
    paid: payable === 0 && (total ?? 0) > 0 ? true : null,
  }
}
