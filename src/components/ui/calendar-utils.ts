// Práce s daty ve tvaru YYYY-MM-DD bez časových pásem — Date se používá jen s místním časem v poledne.

export const MONTHS = ['Leden', 'Únor', 'Březen', 'Duben', 'Květen', 'Červen', 'Červenec', 'Srpen', 'Září', 'Říjen', 'Listopad', 'Prosinec']
export const WEEKDAYS = ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne']

const pad = (n: number) => String(n).padStart(2, '0')

export function toIso(y: number, m: number, d: number): string {
  const date = new Date(y, m, d, 12)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function parseIso(iso: string | null | undefined): { y: number; m: number; d: number } | null {
  const match = iso?.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  return match ? { y: +match[1], m: +match[2] - 1, d: +match[3] } : null
}

export function todayIso(): string {
  const now = new Date()
  return toIso(now.getFullYear(), now.getMonth(), now.getDate())
}

export function addDays(iso: string, days: number): string {
  const p = parseIso(iso) ?? parseIso(todayIso())!
  return toIso(p.y, p.m, p.d + days)
}

export function addMonths(iso: string, months: number): string {
  const p = parseIso(iso) ?? parseIso(todayIso())!
  // 31. 1. + měsíc = 28./29. 2., ne 3. 3.
  const last = new Date(p.y, p.m + months + 1, 0, 12).getDate()
  return toIso(p.y, p.m + months, Math.min(p.d, last))
}

// 6 týdnů po 7 dnech, od pondělí — mřížka má pořád stejnou výšku, ať kalendář neposkakuje.
export function monthGrid(y: number, m: number): { iso: string; day: number; inMonth: boolean }[] {
  const offset = (new Date(y, m, 1, 12).getDay() + 6) % 7
  return Array.from({ length: 42 }, (_, i) => {
    const date = new Date(y, m, 1 - offset + i, 12)
    return { iso: toIso(date.getFullYear(), date.getMonth(), date.getDate()), day: date.getDate(), inMonth: date.getMonth() === m }
  })
}

export function formatShort(iso: string): string {
  const p = parseIso(iso)
  return p ? `${p.d}. ${p.m + 1}. ${p.y}` : ''
}

export function formatLong(iso: string): string {
  const p = parseIso(iso)
  if (!p) return ''
  return new Intl.DateTimeFormat('cs-CZ', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    .format(new Date(p.y, p.m, p.d, 12))
}
