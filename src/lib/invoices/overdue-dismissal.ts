// Zavřené upozornění „N faktur po splatnosti“. Pamatuje si, které faktury byly po splatnosti
// v okamžiku zavření; jakmile přibude jiná faktura po splatnosti, upozornění se ukáže znovu.
// Faktury samotné se nemění.
export const OVERDUE_DISMISS_PREFIX = 'fakturo:overdue-dismissed:'

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'> | null

export function overdueDismissKey(scope: string) {
  return OVERDUE_DISMISS_PREFIX + scope
}

export function readDismissedOverdue(scope: string, storage: Storage): string[] {
  try {
    const value = JSON.parse(storage?.getItem(overdueDismissKey(scope)) ?? '[]')
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : []
  } catch { return [] }
}

export function writeDismissedOverdue(scope: string, ids: string[], storage: Storage) {
  try { storage?.setItem(overdueDismissKey(scope), JSON.stringify([...new Set(ids)].sort())) } catch { /* soukromý režim */ }
}

/** Upozornění je vidět, dokud existuje faktura po splatnosti, kterou uživatel při zavření neviděl. */
export function shouldShowOverdueAlert(currentIds: string[], dismissedIds: string[]): boolean {
  if (currentIds.length === 0) return false
  const dismissed = new Set(dismissedIds)
  return currentIds.some(id => !dismissed.has(id))
}
