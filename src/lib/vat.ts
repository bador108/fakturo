// Výpočet DPH pro kalkulačku na webu. Daň se zaokrouhluje na haléře.
// Z ceny s DPH se daň počítá podle § 37 písm. b) ZDPH: cena − cena / (1 + sazba), tj. cena × sazba / (100 + sazba).
// Zaokrouhlený koeficient 0,1736 se od dubna 2019 nepoužívá.

import { fromCents, toCents, vatCentsFromBase, vatCentsFromGross } from '@/lib/moneyRound'

// Počítá se v celých haléřích (lib/money), aby 21,50 Kč × 21 % dalo 4,52 Kč a ne 4,51 Kč kvůli plovoucí čárce.
export type VatResult = { net: number; vat: number; gross: number }


export function vatFromNet(net: number, rate: number): VatResult {
  const netCents = toCents(net)
  const vatCents = vatCentsFromBase(netCents, rate)
  return { net: fromCents(netCents), vat: fromCents(vatCents), gross: fromCents(netCents + vatCents) }
}

export function vatFromGross(gross: number, rate: number): VatResult {
  const grossCents = toCents(gross)
  const vatCents = vatCentsFromGross(grossCents, rate)
  return { net: fromCents(grossCents - vatCents), vat: fromCents(vatCents), gross: fromCents(grossCents) }
}

const czk = new Intl.NumberFormat('cs-CZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const czkWhole = new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: 2 })

// 12100 → „12 100,00 Kč“; s whole=true bez zbytečných nul („12 100 Kč“)
export function formatKc(n: number, whole = false): string {
  return `${(whole ? czkWhole : czk).format(n)} Kč`
}

// „12 100,5“ i „12100.5“ → 12100.5; prázdné nebo neplatné → NaN
export function parseAmount(input: string): number {
  const cleaned = input.replace(/[\s ]/g, '').replace(',', '.')
  if (cleaned === '' || cleaned === '-') return NaN
  return Number(cleaned)
}
