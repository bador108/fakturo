// Peněžní zaokrouhlování bez chyb plovoucí čárky (0,1 + 0,2, 21,5 × 21 % apod.).
// Počítá se v celých haléřích (centech); polovina se zaokrouhluje od nuly (matematicky),
// takže storno se zápornými částkami vyjde zrcadlově ke kladné faktuře.

/** Zaokrouhlí na celé číslo, polovinu od nuly. Šum plovoucí čárky (2149,9999999997) se nejdřív odstraní. */
export function roundHalfAwayFromZero(n: number): number {
  if (!Number.isFinite(n)) return 0
  const abs = Number(Math.abs(n).toPrecision(15))
  const r = Math.floor(abs + 0.5)
  return n < 0 && r !== 0 ? -r : r
}

/** Částka → celé haléře (centy). */
export function toCents(amount: number): number {
  return roundHalfAwayFromZero((Number(amount) || 0) * 100)
}

/** Celé haléře → částka se dvěma desetinnými místy (bez šumu, 0.3 a ne 0.30000000000000004). */
export function fromCents(cents: number): number {
  return cents / 100
}

/** Zaokrouhlí částku na haléře. */
export function roundMoney(amount: number): number {
  return fromCents(toCents(amount))
}

/** DPH ze základu v haléřích podle § 37 písm. a) ZDPH: základ × sazba, zaokrouhleno na haléře. */
export function vatCentsFromBase(baseCents: number, rate: number): number {
  return roundHalfAwayFromZero((baseCents * (Number(rate) || 0)) / 100)
}

/** DPH z ceny s daní v haléřích podle § 37 písm. b) ZDPH: cena − cena / (1 + sazba), na haléře. */
export function vatCentsFromGross(grossCents: number, rate: number): number {
  const r = Number(rate) || 0
  return roundHalfAwayFromZero((grossCents * r) / (100 + r))
}
