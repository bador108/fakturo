// Hromadné mazání faktur. Platí stejná pravidla jako u mazání jedné faktury:
// smazat jde jen koncept nebo cenovou nabídku, vystavený doklad se ruší stornem.
export const MAX_BULK_DELETE = 100

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export type BulkDeleteParse = { ids: string[] } | { error: 'INVALID' | 'TOO_MANY' }

export function parseBulkDeleteBody(body: unknown): BulkDeleteParse {
  if (!body || typeof body !== 'object' || !Array.isArray((body as { ids?: unknown }).ids)) return { error: 'INVALID' }
  const raw = (body as { ids: unknown[] }).ids
  if (raw.length === 0) return { error: 'INVALID' }
  if (!raw.every(id => typeof id === 'string' && UUID.test(id))) return { error: 'INVALID' }
  const ids = Array.from(new Set((raw as string[]).map(id => id.toLowerCase())))
  if (ids.length > MAX_BULK_DELETE) return { error: 'TOO_MANY' }
  return { ids }
}

export interface BulkDeleteResult {
  deleted: string[]
  locked: string[]
  notFound: string[]
  failed: string[]
}

/** Smazatelný je jen koncept nebo nabídka — stejná podmínka jako isLocked a delete_invoice_atomic. */
export function isBulkDeletable(inv: { status: string; invoice_type: string }): boolean {
  return inv.status === 'draft' || inv.invoice_type === 'nabidka'
}
