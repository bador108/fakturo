// Čísla a data z exportů: české i anglické zápisy („1 234,50 Kč“, „1,234.50“, „28. 9. 2026“, „2026-09-28“).

export function parseNumber(raw: string | null | undefined): number | null {
  if (raw == null) return null
  let s = String(raw).replace(/[\s  ]/g, '').replace(/[^\d.,-]/g, '')
  if (!/\d/.test(s)) return null
  const lastComma = s.lastIndexOf(',')
  const lastDot = s.lastIndexOf('.')
  if (lastComma >= 0 && lastDot >= 0) {
    // Oddělovač desetin je ten, který stojí víc vpravo; druhý odděluje tisíce.
    s = lastComma > lastDot ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '')
  } else if (lastComma >= 0) {
    s = (s.match(/,/g) ?? []).length > 1 ? s.replace(/,/g, '') : s.replace(',', '.')
  } else if ((s.match(/\./g) ?? []).length > 1) {
    s = s.replace(/\./g, '')
  }
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}

const pad = (n: number) => String(n).padStart(2, '0')

function validIso(y: number, m: number, d: number): string | null {
  if (y < 1990 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null
  const date = new Date(Date.UTC(y, m - 1, d))
  if (date.getUTCMonth() !== m - 1) return null
  return `${y}-${pad(m)}-${pad(d)}`
}

export function parseDate(raw: string | null | undefined): string | null {
  if (!raw) return null
  const s = String(raw).trim()
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  if (m) return validIso(+m[1], +m[2], +m[3])
  m = s.match(/^(\d{1,2})\s*[./]\s*(\d{1,2})\s*[./]\s*(\d{2,4})/)
  if (m) return validIso(m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[2], +m[1])
  return null
}

// IČO jsou jen číslice; DIČ velkými písmeny bez mezer.
export const cleanIco = (s?: string | null) => (s ?? '').replace(/\D/g, '').slice(0, 12) || undefined
export const cleanDic = (s?: string | null) => (s ?? '').replace(/\s/g, '').toUpperCase().slice(0, 16) || undefined

export function cleanText(s: string | null | undefined, max = 200): string | undefined {
  const t = (s ?? '').replace(/\s+/g, ' ').trim()
  return t ? t.slice(0, max) : undefined
}

// Klíč pro porovnání názvů: bez diakritiky, malá písmena, bez interpunkce a právní formy.
export function nameKey(name: string): string {
  return name
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\b(s\.?\s?r\.?\s?o\.?|a\.?\s?s\.?|spol\.?|v\.?\s?o\.?\s?s\.?|k\.?\s?s\.?)\b/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

// Sazby DPH se na starých fakturách liší (10 %, 15 % do roku 2023) — ponecháme skutečnou, jen zaokrouhlenou.
export function snapVatRate(rate: number | null | undefined): number {
  if (rate == null || !Number.isFinite(rate) || rate < 0) return 0
  return Math.round(Math.min(rate, 30))
}
