import type { InvoiceFormData } from '@/types'
import { isInvoiceTransferId } from '@/lib/auth/return-to'
import { sanitizeInvoiceFormData } from './form-cache'

const TRANSFER_PREFIX = 'fakturo:invoice-transfer:v1:'
const GENERATOR_PREFIX = 'fakturo:generator-draft:v1:'
export const INVOICE_TRANSFER_TTL = 30 * 60_000
export const GENERATOR_DRAFT_TTL = 24 * 60 * 60_000
const MAX_BYTES = 180_000
const scopeValid = (scope: unknown): scope is string | null => scope === null || (typeof scope === 'string' && /^[a-f0-9]{64}$/.test(scope))

interface SourceDraft { scope: string | null; updatedAt: number; language: InvoiceFormData['language'] }
interface Envelope { version: 1; scope: string | null; createdAt: number; data: InvoiceFormData; sourceDraft?: SourceDraft }
const sameEditableInvoice = (left: InvoiceFormData, right: InvoiceFormData) => JSON.stringify({ ...left, language: null }) === JSON.stringify({ ...right, language: null })
function storage(): Storage | null {
  try { return typeof window === 'undefined' ? null : window.localStorage } catch { return null }
}
function read(key: string, ttl: number, now = Date.now()): Envelope | null {
  const cache = storage()
  if (!cache) return null
  try {
    const raw = cache.getItem(key)
    if (!raw) return null
    if (raw.length > MAX_BYTES) { cache.removeItem(key); return null }
    const value = JSON.parse(raw)
    if (!value || value.version !== 1 || !scopeValid(value.scope) || !Number.isFinite(value.createdAt) || value.createdAt > now || now - value.createdAt >= ttl) { cache.removeItem(key); return null }
    const data = sanitizeInvoiceFormData(value.data)
    if (!data) { cache.removeItem(key); return null }
    const source = value.sourceDraft
    if (source !== undefined && (!source || !scopeValid(source.scope) || (source.scope !== null && source.scope !== value.scope) || !Number.isFinite(source.updatedAt) || source.updatedAt > value.createdAt || (source.language !== null && !['cs', 'en', 'de', 'fr', 'es', 'it', 'pl', 'nl', 'pt', 'sk'].includes(source.language)))) { cache.removeItem(key); return null }
    return { version: 1, scope: value.scope, createdAt: value.createdAt, data, ...(source ? { sourceDraft: { scope: source.scope, updatedAt: source.updatedAt, language: source.language } } : {}) }
  } catch { return null }
}
function write(key: string, value: Envelope): boolean {
  try {
    const raw = JSON.stringify(value)
    if (raw.length > MAX_BYTES) return false
    const cache = storage()
    if (!cache) return false
    cache.setItem(key, raw)
    return true
  } catch { return false }
}

export function createInvoiceTransfer(data: InvoiceFormData, scope: string | null): string | null {
  const clean = sanitizeInvoiceFormData(data)
  if (!clean || !scopeValid(scope) || typeof crypto?.randomUUID !== 'function') return null
  const cache = storage()
  if (!cache) return null
  // Bound the number of abandoned transfers, and remove expired data on this journey.
  try {
    const keys = Array.from({ length: cache.length }, (_, index) => cache.key(index)).filter((key): key is string => !!key?.startsWith(TRANSFER_PREFIX))
    for (const key of keys) read(key, INVOICE_TRANSFER_TTL)
    const live = keys.filter(key => cache.getItem(key) !== null)
    for (const key of live.slice(0, Math.max(0, live.length - 3))) cache.removeItem(key)
  } catch { return null }
  const id = crypto.randomUUID()
  const original = read(generatorKey(scope), GENERATOR_DRAFT_TTL)
  const sourceDraft = original?.scope === scope && sameEditableInvoice(original.data, clean)
    ? { scope, updatedAt: original.createdAt, language: original.data.language ?? null } : undefined
  return write(`${TRANSFER_PREFIX}${id}`, { version: 1, scope, createdAt: Date.now(), data: clean, sourceDraft }) ? id : null
}

/** Call only after the authenticated account scope has been verified against the server. */
export function claimInvoiceTransfer(id: string, scope: string): InvoiceFormData | null {
  if (!isInvoiceTransferId(id) || !scopeValid(scope) || scope === null) return null
  const key = `${TRANSFER_PREFIX}${id}`
  const value = read(key, INVOICE_TRANSFER_TTL)
  if (!value || (value.scope !== null && value.scope !== scope)) return null
  // An anonymous draft binds once to its destination account before it can be read again.
  if (value.scope === null && !write(key, { ...value, scope })) return null
  return value.data
}

/** Remove only after the destination has safely cached or saved the imported form. */
export function completeInvoiceTransfer(id: string, scope: string): void {
  if (!isInvoiceTransferId(id) || !scopeValid(scope) || scope === null) return
  const key = `${TRANSFER_PREFIX}${id}`
  const value = read(key, INVOICE_TRANSFER_TTL)
  if (value?.scope !== scope) return
  // An anonymous generator draft must not reappear after this account logs out.
  // Only clear the exact source snapshot; another tab may have made a new draft.
  if (value.sourceDraft) {
    const source = read(generatorKey(value.sourceDraft.scope), GENERATOR_DRAFT_TTL)
    if (source?.scope === value.sourceDraft.scope && source.createdAt === value.sourceDraft.updatedAt && source.data.language === value.sourceDraft.language && sameEditableInvoice(source.data, value.data)) clearGeneratorDraft(value.sourceDraft.scope)
  }
  try { storage()?.removeItem(key) } catch { /* Browser storage can be disabled at any time. */ }
}

function generatorKey(scope: string | null): string { return `${GENERATOR_PREFIX}${scope ?? 'public'}` }
export function readGeneratorDraft(scope: string | null): InvoiceFormData | null {
  if (!scopeValid(scope)) return null
  const value = read(generatorKey(scope), GENERATOR_DRAFT_TTL)
  return value?.scope === scope ? value.data : null
}
export function saveGeneratorDraft(data: InvoiceFormData, scope: string | null): boolean {
  const clean = sanitizeInvoiceFormData(data)
  if (!clean || !scopeValid(scope)) return false
  const existing = read(generatorKey(scope), GENERATOR_DRAFT_TTL)
  // Re-verifying a session must not make an unchanged draft look like a new edit.
  if (existing?.scope === scope && JSON.stringify(existing.data) === JSON.stringify(clean)) return true
  return write(generatorKey(scope), { version: 1, scope, createdAt: Date.now(), data: clean })
}
export function clearGeneratorDraft(scope: string | null): void {
  if (!scopeValid(scope)) return
  try { storage()?.removeItem(generatorKey(scope)) } catch { /* Keep live form usable. */ }
}
