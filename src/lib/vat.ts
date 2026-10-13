// Výpočet DPH pro kalkulačku na webu. Daň se zaokrouhluje na haléře.
// Z ceny s DPH se daň počítá vzorcem cena × sazba / (100 + sazba) — koeficient se od dubna 2019 nepoužívá.

export type VatResult = { net: number; vat: number; gross: number }

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100

export function vatFromNet(net: number, rate: number): VatResult {
  const vat = round2((net * rate) / 100)
  return { net: round2(net), vat, gross: round2(net + vat) }
}

export function vatFromGross(gross: number, rate: number): VatResult {
  const vat = round2((gross * rate) / (100 + rate))
  return { net: round2(gross - vat), vat, gross: round2(gross) }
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
