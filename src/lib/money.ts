import type { Currency } from '@/lib/countries'

// Formát částky podle jazyka a země (24 850 Kč, $24,850, 24.850 €).
export function formatMoney(amount: number, currency: string, formatLocale: string, decimals: 0 | 2 = 0): string {
  return new Intl.NumberFormat(formatLocale, {
    style: 'currency', currency, minimumFractionDigits: decimals, maximumFractionDigits: decimals,
  }).format(amount)
}

// Ukázková čísla na webu a v ukázkách appky: stejné příklady, jen v měně země a v uvěřitelné výši.
// Přibližné kurzy (Kč za jednotku) — jde jen o ilustraci, ne o přepočet peněz.
const CZK_PER_UNIT: Record<Currency, number> = { CZK: 1, EUR: 25, USD: 22, GBP: 29, PLN: 5.9 }

export function demoAmount(czk: number, currency: Currency): number {
  if (currency === 'CZK') return czk
  const v = Math.abs(czk) / CZK_PER_UNIT[currency]
  const step = v >= 1000 ? 50 : v >= 200 ? 10 : v >= 50 ? 5 : 1
  return Math.sign(czk) * Math.max(step, Math.round(v / step) * step)
}
