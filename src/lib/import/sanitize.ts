import type { ImportInvoice, ImportItem, ImportParty, ImportSender } from './types'
import { cleanDic, cleanIco, cleanText, parseDate, snapVatRate } from './parse-utils'

// Serverová kontrola dat z importu — prohlížeči nevěříme, všechno se znovu ořízne a ověří.

const str = (v: unknown, max: number) => (typeof v === 'string' ? cleanText(v, max) : undefined)
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e10 ? v : null)
const date = (v: unknown) => (typeof v === 'string' ? parseDate(v) : null)

export function sanitizeParty(v: unknown): ImportParty | null {
  if (!v || typeof v !== 'object') return null
  const p = v as Record<string, unknown>
  const name = str(p.name, 200)
  if (!name) return null
  return {
    name,
    ico: cleanIco(str(p.ico, 20)),
    dic: cleanDic(str(p.dic, 20)),
    email: str(p.email, 200),
    phone: str(p.phone, 50),
    address: str(p.address, 200),
    city: str(p.city, 100),
    zip: str(p.zip, 20),
    country: str(p.country, 2)?.toUpperCase(),
  }
}

function sanitizeSender(v: unknown): ImportSender | undefined {
  const party = sanitizeParty(v)
  if (!party) return undefined
  const p = v as Record<string, unknown>
  return { ...party, bank: str(p.bank, 60), iban: str(p.iban, 40) }
}

function sanitizeItem(v: unknown): ImportItem | null {
  if (!v || typeof v !== 'object') return null
  const i = v as Record<string, unknown>
  const quantity = num(i.quantity)
  const unitPrice = num(i.unit_price)
  if (quantity == null || unitPrice == null) return null
  return {
    description: str(i.description, 500) ?? 'Položka',
    quantity,
    unit: str(i.unit, 20),
    unit_price: unitPrice,
    vat_rate: snapVatRate(num(i.vat_rate)),
  }
}

export function sanitizeInvoice(v: unknown): ImportInvoice | null {
  if (!v || typeof v !== 'object') return null
  const i = v as Record<string, unknown>
  const number = str(i.invoice_number, 60)
  const issue = date(i.issue_date)
  const client = sanitizeParty(i.client)
  // A historical document must keep every line. Never silently truncate a long
  // invoice or discard one malformed line while retaining its original totals.
  if (!Array.isArray(i.items) || !i.items.length || i.items.length > 200) return null
  const parsedItems = i.items.map(sanitizeItem)
  if (parsedItems.some(item => item === null)) return null
  const items = parsedItems as ImportItem[]
  if (!number || !issue || !client || !items.length) return null

  const type = i.invoice_type === 'zalohova' || i.invoice_type === 'opravny' ? i.invoice_type : 'faktura'
  const currency = typeof i.currency === 'string' && /^[A-Z]{3}$/.test(i.currency) ? i.currency : 'CZK'
  return {
    invoice_number: number,
    invoice_type: type,
    issue_date: issue,
    due_date: date(i.due_date) ?? issue,
    duzp: date(i.duzp) ?? undefined,
    currency,
    vat_payer: i.vat_payer === true,
    variable_symbol: str(i.variable_symbol, 20),
    notes: str(i.notes, 1000),
    sender: sanitizeSender(i.sender),
    client,
    items,
    subtotal: num(i.subtotal) ?? undefined,
    vat_amount: num(i.vat_amount) ?? undefined,
    total: num(i.total) ?? undefined,
    paid: i.paid === true ? true : i.paid === false ? false : null,
  }
}
