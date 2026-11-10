// Potvrzení po uložení faktury: text toastu a krátký příznak „Uloženo“ přes přesměrování na detail.
interface StorageLike { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem(key: string): void }
const KEY = 'fakturo:invoice-just-saved:v1'
const idValid = (id: string) => /^[0-9a-f-]{36}$/i.test(id)
export const SAVED_FEEDBACK_MS = 2500

/** „2026-001 · Novák s.r.o.“ — prázdné části vynechá. */
export function savedToastDetail(invoiceNumber: string | null | undefined, clientName: string | null | undefined): string {
  return [invoiceNumber?.trim(), clientName?.trim()].filter(Boolean).join(' · ')
}

export function markJustSaved(invoiceId: string, storage: StorageLike | null, now = Date.now()): void {
  if (!storage || !idValid(invoiceId)) return
  try { storage.setItem(KEY, JSON.stringify({ invoiceId, at: now })) } catch { /* best effort */ }
}

/** True jen pro právě uloženou fakturu a jen jednou (příznak se hned smaže); starý příznak se ignoruje. */
export function takeJustSaved(invoiceId: string, storage: StorageLike | null, now = Date.now()): boolean {
  if (!storage) return false
  try {
    const raw = storage.getItem(KEY)
    if (!raw) return false
    const value = JSON.parse(raw) as { invoiceId?: unknown; at?: unknown }
    if (value?.invoiceId !== invoiceId) return false
    storage.removeItem(KEY)
    return typeof value.at === 'number' && now - value.at >= 0 && now - value.at < 15_000
  } catch { return false }
}
