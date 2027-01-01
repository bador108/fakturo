// Zákonný úrok z prodlení podle nařízení č. 351/2013 Sb. a metodiky ČNB:
// repo sazba ČNB k prvnímu dni pololetí, v němž prodlení začalo, plus 8 p. b.
// Sazby pro rok 2026 jsou převzaté z článku splatnost-faktury (zdroje ČNB, ověřeno v repu).

export const LATE_PAYMENT_RATES_2026 = {
  h1: { repo: 3.5, interest: 11.5, label: '1. pololetí 2026' },
  h2: { repo: 3.75, interest: 11.75, label: '2. pololetí 2026' },
} as const

export const COLLECTION_COST_PAUSHAL = 1200

// Přidání období 2027. Název původní konstanty zůstává kvůli kompatibilitě.
export const LATE_PAYMENT_RATES = {
  ...LATE_PAYMENT_RATES_2026,
  h1_2027: { repo: 4, interest: 12, label: '1. pololetí 2027' },
} as const

export type HalfYear = keyof typeof LATE_PAYMENT_RATES

export function interestForPeriod(amount: number, days: number, half: HalfYear): number {
  if (!Number.isFinite(amount) || !Number.isFinite(days) || amount < 0 || days < 0) return NaN
  const rate = LATE_PAYMENT_RATES[half].interest / 100
  return Math.round(((amount * rate * days) / 365) * 100) / 100
}

export function halfYearOf(isoDate: string): HalfYear | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate)
  if (!match) return null
  const month = Number(match[2])
  if (month < 1 || month > 12) return null
  return month <= 6 ? 'h1' : 'h2'
}

// ISO datum (RRRR-MM-DD) česky bez nul: 2026-10-01 → „1. 10. 2026“. Za rokem se tečka nepíše.
export function formatCzDate(isoDate: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate)
  if (!match) return null
  return `${Number(match[3])}. ${Number(match[2])}. ${match[1]}`
}

// Věta pod výsledkem: „Když byla splatnost 1. 10. 2026 a prodlení trvalo 30 dní, zaplaceno bylo 31. 10. 2026.“
export function paymentTimelineSentence(dueIso: string, delay: number, paidOn: string): string | null {
  const due = formatCzDate(dueIso)
  if (!due) return null
  return `Když byla splatnost ${due} a prodlení trvalo ${delay} dní, zaplaceno bylo ${paidOn}.`
}
