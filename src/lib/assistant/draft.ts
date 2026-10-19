import type { InvoiceDraft, AssistantCurrency } from './types'
import { COUNTRY_CODES } from '../countries'
const currencies: AssistantCurrency[] = ['CZK', 'EUR', 'USD', 'GBP', 'PLN']
const text = (value: unknown, max: number) => typeof value === 'string' ? value.trim().slice(0, max) : ''
const object = (value: unknown): Record<string, unknown> | null => value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null
export function parseInvoiceDraft(value: unknown): InvoiceDraft | null {
  const data = object(value)
  if (!data || !text(data.client_name, 200) || !currencies.includes(data.currency as AssistantCurrency)) return null
  if (!Array.isArray(data.items) || data.items.length < 1 || data.items.length > 20) return null
  const items: InvoiceDraft['items'] = []
  for (const raw of data.items) {
    const item = object(raw)
    if (!item || !text(item.description, 500)) return null
    const quantity = item.quantity, price = item.unit_price, vat = item.vat_rate
    if (typeof quantity !== 'number' || !Number.isFinite(quantity) || quantity <= 0 || quantity > 1e7) return null
    if (typeof price !== 'number' || !Number.isFinite(price) || price < 0 || price * quantity > 1e12) return null
    if (vat !== null && vat !== undefined && (typeof vat !== 'number' || !Number.isFinite(vat) || vat < 0 || vat > 30)) return null
    items.push({ description: text(item.description, 500), quantity, unit: text(item.unit, 20), unit_price: price, vat_rate: typeof vat === 'number' ? vat : null })
  }
  const draft: InvoiceDraft = { client_name: text(data.client_name, 200), currency: data.currency as AssistantCurrency, vat_payer: typeof data.vat_payer === 'boolean' ? data.vat_payer : null, items }
  if (data.client_id !== undefined && data.client_id !== null && data.client_id !== '') {
    if (typeof data.client_id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(data.client_id)) return null
    draft.client_id = data.client_id
  }
  if (data.client_country !== undefined && data.client_country !== null && data.client_country !== '') {
    if (!COUNTRY_CODES.includes(data.client_country as typeof COUNTRY_CODES[number])) return null
    draft.client_country = data.client_country as string
  }
  for (const key of ['client_ico', 'client_dic', 'client_address', 'client_city', 'client_zip', 'client_email'] as const) {
    const value = text(data[key], key === 'client_address' ? 300 : 200)
    if (value) draft[key] = value
  }
  // client_id is only an untrusted reference, resolved against the authenticated account on the server.
  // Supplier, ownership, invoice IDs, status and send/save flags are never accepted from a model.
  return draft
}
export const DRAFT_EVENT = 'faktik:invoice-draft'
const STORAGE_KEY = 'faktik:invoice-draft:v1'
export function savePendingDraft(draft: InvoiceDraft, scope?: string): void {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ draft, scope, expires: Date.now() + 30 * 60_000 }))
}
export function consumePendingDraft(scope?: string): InvoiceDraft | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    sessionStorage.removeItem(STORAGE_KEY)
    if (!raw) return null
    const value = JSON.parse(raw)
    if (typeof value.expires !== 'number' || value.expires < Date.now() || value.scope !== scope) return null
    return parseInvoiceDraft(value.draft)
  } catch { return null }
}
// A structural type keeps this bridge independent of the database and of Next.js.
type FormFields = {
 client_name: string; currency: AssistantCurrency; vat_payer: boolean
 items: { description: string; quantity: number; unit: string; unit_price: number; vat_rate: number }[]
}
export function applyInvoiceDraft<T extends FormFields>(form: T, draft: InvoiceDraft, defaultUnit: string): T {
  const client: Record<string, string> = {}
  for (const key of ['client_name','client_ico','client_dic','client_address','client_city','client_zip','client_email','client_country'] as const) {
    if (draft[key]) client[key] = draft[key]!
    else if (draft.client_name !== form.client_name && key !== 'client_country') client[key] = ''
  }
  return {
    ...form, ...client, currency: draft.currency,
    vat_payer: draft.vat_payer ?? form.vat_payer,
    items: draft.items.map((item, index) => ({ ...item, unit: item.unit || defaultUnit, vat_rate: draft.vat_payer === false ? 0 : item.vat_rate ?? form.items[index]?.vat_rate ?? form.items[0]?.vat_rate ?? 0 })),
  }
}
