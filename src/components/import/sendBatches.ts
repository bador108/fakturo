import type { ImportResult } from '@/lib/import/types'

const BATCH = 100

export const emptyResult = (): ImportResult => ({ imported: 0, duplicates: 0, invalid: 0, clientsCreated: 0, clientsSkippedByLimit: 0 })

export function addResults(a: ImportResult, b: ImportResult): ImportResult {
  return {
    imported: a.imported + b.imported,
    duplicates: a.duplicates + b.duplicates,
    invalid: a.invalid + b.invalid,
    clientsCreated: a.clientsCreated + b.clientsCreated,
    clientsSkippedByLimit: a.clientsSkippedByLimit + b.clientsSkippedByLimit,
  }
}

// Posílá data na server po dávkách, ať se vejdou do limitu požadavku a dá se ukázat postup.
export async function sendInBatches(
  kind: 'invoices' | 'clients',
  items: unknown[],
  status: 'paid' | 'sent',
  onProgress: (done: number) => void,
): Promise<ImportResult> {
  let total = emptyResult()
  for (let i = 0; i < items.length; i += BATCH) {
    const res = await fetch('/api/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind, items: items.slice(i, i + BATCH), status }),
    })
    const data = await res.json().catch(() => null)
    // Bez hlášky z API ukáže volající obecnou chybu v jazyce stránky
    if (!res.ok) throw new Error(data?.error ?? '')
    total = addResults(total, data as ImportResult)
    onProgress(Math.min(items.length, i + BATCH))
  }
  return total
}
