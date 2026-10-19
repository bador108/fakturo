import type { Currency, InvoiceFormData, InvoiceItemDraft } from '@/types'

export const FORM_CACHE_TTL = 24 * 60 * 60 * 1000
const MAX_CACHE_LENGTH = 220_000
const CURRENCIES = ['CZK', 'EUR', 'USD', 'GBP', 'PLN']
const TYPES = ['faktura', 'zalohova', 'opravny', 'nabidka', 'ddpp']
const LANGUAGES = ['cs', 'en', 'de', 'fr', 'es', 'it', 'pl', 'nl', 'pt', 'sk']
export type FormDraftSource = 'invoice_form' | 'generator' | 'faktik'
export interface FormStorage { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem(key: string): void }
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const text = (value: unknown, max: number): value is string => typeof value === 'string' && value.length <= max
const number = (value: unknown, max: number): value is number => typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= max

// Only editable fields cross a browser-storage boundary. IDs, status, ownership,
// totals, receipt paths and other server-owned fields are never restored.
export function sanitizeInvoiceFormData(value: unknown): InvoiceFormData | null {
  if (!object(value) || !TYPES.includes(String(value.invoice_type)) || !CURRENCIES.includes(String(value.currency))) return null
  if (!['bank_transfer', 'cash', 'card'].includes(String(value.payment_method))) return null
  if (typeof value.vat_payer !== 'boolean' || typeof value.reverse_charge !== 'boolean') return null
  const fields = ['sender_name', 'sender_address', 'sender_city', 'sender_zip', 'sender_country', 'sender_ico', 'sender_dic', 'sender_bank', 'sender_iban', 'sender_email', 'sender_phone', 'sender_logo_url', 'sender_business_registry', 'sender_web', 'client_name', 'client_address', 'client_city', 'client_zip', 'client_country', 'client_ico', 'client_dic', 'client_email', 'invoice_number', 'issue_date', 'duzp', 'due_date', 'variable_symbol', 'notes'] as const
  const result: Record<string, unknown> = {}
  for (const key of fields) {
    if (!text(value[key], key === 'notes' ? 10_000 : 2_000)) return null
    result[key] = value[key]
  }
  if (!Array.isArray(value.items) || value.items.length > 200) return null
  const items: InvoiceItemDraft[] = []
  for (const item of value.items) {
    if (!object(item) || !text(item.description, 2_000) || !text(item.unit, 100) || !number(item.quantity, 1e9) || !number(item.unit_price, 1e12) || !number(item.vat_rate, 100)) return null
    items.push({ description: item.description, unit: item.unit, quantity: item.quantity, unit_price: item.unit_price, vat_rate: item.vat_rate })
  }
  if (value.accent_color !== undefined && (!text(value.accent_color, 32) || !/^#[a-f0-9]{6}$/i.test(value.accent_color))) return null
  if (value.language != null && !LANGUAGES.includes(String(value.language))) return null
  if (value.correction_reason !== undefined && !text(value.correction_reason, 5_000)) return null
  return { ...result, invoice_type: value.invoice_type, payment_method: value.payment_method, currency: value.currency, vat_payer: value.vat_payer, reverse_charge: value.reverse_charge, items, accent_color: value.accent_color, language: value.language ?? null, correction_reason: value.correction_reason } as InvoiceFormData
}

export interface ExpenseFormFields { date: string; vendor: string; description: string; amount: string; currency: Currency; category: string; vat_claimable: boolean }
export interface ExpenseWorkspace { form: ExpenseFormFields; quickText: string; showForm: boolean; editingId: string | null; editBase: string; receiptAttached: boolean }
export function sanitizeExpenseWorkspace(value: unknown): ExpenseWorkspace | null {
  if (!object(value) || !object(value.form)) return null
  const f = value.form
  if (!text(f.date, 10) || !text(f.vendor, 2_000) || !text(f.description, 5_000) || !text(f.amount, 50) || !text(f.category, 100) || !CURRENCIES.includes(String(f.currency)) || typeof f.vat_claimable !== 'boolean') return null
  if (!text(value.quickText, 10_000) || typeof value.showForm !== 'boolean' || typeof value.receiptAttached !== 'boolean' || !text(value.editBase, 64)) return null
  if (value.editingId !== null && (typeof value.editingId !== 'string' || !/^[a-f0-9-]{36}$/i.test(value.editingId))) return null
  return { form: { date: f.date, vendor: f.vendor, description: f.description, amount: f.amount, currency: f.currency as Currency, category: f.category, vat_claimable: f.vat_claimable }, quickText: value.quickText, showForm: value.showForm, editingId: value.editingId as string | null, editBase: value.editBase, receiptAttached: value.receiptAttached }
}

export function formFingerprint(value: unknown): string {
  const input = JSON.stringify(value)
  let a = 2166136261, b = 5381
  for (let i = 0; i < input.length; i++) { a = Math.imul(a ^ input.charCodeAt(i), 16777619); b = Math.imul(b, 33) ^ input.charCodeAt(i) }
  return `${(a >>> 0).toString(16).padStart(8, '0')}${(b >>> 0).toString(16).padStart(8, '0')}`
}
export function formCacheKey(scope: string, record: string): string | null {
  return /^[a-f0-9]{64}$/.test(scope) && /^[a-z0-9:-]{1,100}$/i.test(record) ? `fakturo:form:v1:${scope}:${record}` : null
}
export function clearFormCache(storage: FormStorage | null, scope: string, record: string): void {
  const key = formCacheKey(scope, record)
  if (!key) return
  try { storage?.removeItem(key) } catch { /* Local storage may be unavailable. */ }
}
export function saveFormCache<T>(storage: FormStorage | null, scope: string, record: string, baseline: string, value: T, sanitize: (value: unknown) => T | null, now = Date.now(), source?: FormDraftSource): boolean {
  const key = formCacheKey(scope, record)
  const safe = sanitize(value)
  if (!storage || !key || !safe) return false
  try {
    const raw = JSON.stringify({ version: 1, scope, record, baseline, updatedAt: now, source, value: safe })
    if (raw.length > MAX_CACHE_LENGTH) return false
    storage.setItem(key, raw)
    return true
  } catch { return false }
}
export function readFormCache<T>(storage: FormStorage | null, scope: string, record: string, baseline: string, sanitize: (value: unknown) => T | null, now = Date.now()): { value: T; state: 'restored'; source?: FormDraftSource } | { state: 'conflict' } | null {
  const key = formCacheKey(scope, record)
  if (!storage || !key) return null
  try {
    const raw = storage.getItem(key)
    if (!raw) return null
    if (raw.length > MAX_CACHE_LENGTH) throw new Error('oversize')
    const cached: unknown = JSON.parse(raw)
    if (!object(cached) || cached.version !== 1 || cached.scope !== scope || cached.record !== record || typeof cached.updatedAt !== 'number' || cached.updatedAt > now + 60_000 || now - cached.updatedAt >= FORM_CACHE_TTL) throw new Error('invalid')
    if (cached.baseline !== baseline) { clearFormCache(storage, scope, record); return { state: 'conflict' } }
    const value = sanitize(cached.value)
    if (!value) throw new Error('invalid')
    const source = cached.source === 'generator' || cached.source === 'faktik' || cached.source === 'invoice_form' ? cached.source : undefined
    return { value, state: 'restored', ...(source ? { source } : {}) }
  } catch { clearFormCache(storage, scope, record); return null }
}

export function browserFormStorage(): FormStorage | null {
  try { return window.localStorage } catch { return null }
}
