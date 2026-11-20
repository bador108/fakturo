// Orientační odhad daně z příjmů a odvodů OSVČ (hlavní činnost, bez dalších slev).
// Čísla platí pro rok 2026. Ověřeno u Finanční správy (sazby, 36násobek průměrné mzdy, sleva na
// poplatníka, paušální režim) a v přehledech minimálních záloh. Minimální zálohy na sociální
// pojištění se v roce 2026 od července snížily z 5 720 na 5 005 Kč (zpětně od ledna), proto je tady
// už nová hodnota. Pro další roky je potřeba doplnit novou položku v RULES.

export interface TaxRules {
  year: number
  averageWage: number
  incomeTaxRate: number
  higherTaxRate: number
  higherTaxThreshold: number
  taxpayerCredit: number
  // minMonthly = minimální měsíční záloha (text v UI), minBaseMonthly = minimální měsíční vyměřovací základ,
  // ze kterého se počítá roční minimum pojistného (zaokrouhlené na koruny nahoru za celý rok).
  social: { rate: number; baseShare: number; minMonthly: number; minBaseMonthly: number; maxBase: number }
  health: { rate: number; baseShare: number; minMonthly: number; minBaseMonthly: number }
  flatTaxMonthly: [number, number, number]
  flatTaxLimits: [number, number, number]
}

const AVERAGE_WAGE_2026 = 48_967

export const RULES: Record<number, TaxRules> = {
  2026: {
    year: 2026,
    averageWage: AVERAGE_WAGE_2026,
    incomeTaxRate: 0.15,
    higherTaxRate: 0.23,
    higherTaxThreshold: 36 * AVERAGE_WAGE_2026,
    taxpayerCredit: 30_840,
    // ČSSZ: vyměřovací základ = 55 % zisku, min. 17 139 Kč měsíčně (od 7/2026 zpětně od ledna), max. 48× průměrná mzda.
    social: { rate: 0.292, baseShare: 0.55, minMonthly: 5_005, minBaseMonthly: 17_139, maxBase: 48 * AVERAGE_WAGE_2026 },
    // Zdravotní: 50 % zisku, min. vyměřovací základ = polovina průměrné mzdy.
    health: { rate: 0.135, baseShare: 0.5, minMonthly: 3_306, minBaseMonthly: AVERAGE_WAGE_2026 / 2 },
    flatTaxMonthly: [9_162, 16_745, 27_139],
    flatTaxLimits: [1_000_000, 1_500_000, 2_000_000],
  },
}

export const LATEST_RULES_YEAR = 2026

export function rulesFor(year: number): { rules: TaxRules; exact: boolean } {
  const exact = year in RULES
  return { rules: exact ? RULES[year] : RULES[LATEST_RULES_YEAR], exact }
}

// Výdajový paušál: procento z příjmů a strop samotných výdajů (§ 7 odst. 7 ZDP, od roku 2023):
// 80 % max. 1,6 mil. Kč, 60 % max. 1,2 mil. Kč, 40 % max. 800 tis. Kč, 30 % max. 600 tis. Kč.
// Popisky jsou v překladech taxEstimate.cz.flatOptions.
export const FLAT_EXPENSE_OPTIONS = [
  { pct: 80, cap: 1_600_000 },
  { pct: 60, cap: 1_200_000 },
  { pct: 40, cap: 800_000 },
  { pct: 30, cap: 600_000 },
] as const

export interface Breakdown {
  expenses: number
  profit: number
  incomeTax: number
  social: number
  health: number
  total: number
}

const roundDown100 = (n: number) => Math.floor(n / 100) * 100

export function calcBreakdown(income: number, expenses: number, rules: TaxRules): Breakdown {
  const profit = Math.max(0, income - expenses)

  const taxBase = roundDown100(profit)
  const rawTax =
    rules.incomeTaxRate * Math.min(taxBase, rules.higherTaxThreshold) +
    rules.higherTaxRate * Math.max(0, taxBase - rules.higherTaxThreshold)
  const incomeTax = Math.max(0, Math.ceil(rawTax - rules.taxpayerCredit))

  const socialBase = Math.min(Math.max(profit * rules.social.baseShare, rules.social.minBaseMonthly * 12), rules.social.maxBase)
  const social = Math.ceil(socialBase * rules.social.rate)

  const healthBase = Math.max(profit * rules.health.baseShare, rules.health.minBaseMonthly * 12)
  const health = Math.ceil(healthBase * rules.health.rate)

  return { expenses, profit, incomeTax, social, health, total: incomeTax + social + health }
}

export function flatExpenses(income: number, pct: number): number {
  const option = FLAT_EXPENSE_OPTIONS.find(o => o.pct === pct) ?? FLAT_EXPENSE_OPTIONS[1]
  // Strop platí pro výdaje, ne pro příjmy: 2 mil. Kč při 60 % = 1,2 mil. Kč (ne 60 % z 1,2 mil.).
  return Math.min(Math.max(0, income) * (option.pct / 100), option.cap)
}

export interface FlatTaxResult {
  eligible: boolean
  band: 1 | 2 | 3 | null
  yearly: number
  // Klíč důvodu v překladech taxEstimate.cz.reasons. U 'band2' je paušální daň dostupná, ale až
  // ve vyšším pásmu kvůli výši příjmů a druhu činnosti (text vysvětluje podmínky pásem).
  reason?: 'vatPayer' | 'band2' | 'over'
}

// Paušální daň nahrazuje daň z příjmů i obě pojištění jednou měsíční platbou. Podmínky pásem podle
// Finanční správy (§ 2a ZDP, platí pro 2025 i 2026). Předpokládáme, že všechny příjmy patří pod
// zvolený výdajový paušál (tj. aspoň 75 % příjmů):
//   I. pásmo:  do 1 mil. Kč; do 1,5 mil. Kč při paušálu 80 nebo 60 %; do 2 mil. Kč při paušálu 80 %
//   II. pásmo: do 1,5 mil. Kč; do 2 mil. Kč při paušálu 80 nebo 60 %
//   III. pásmo: do 2 mil. Kč bez ohledu na činnost
// Kdo splní podmínky nižšího pásma, může i do vyššího; vracíme nejnižší (nejlevnější) dostupné.
export function calcFlatTax(income: number, vatPayer: boolean, flatPct: number, rules: TaxRules): FlatTaxResult {
  if (vatPayer) return { eligible: false, band: null, yearly: 0, reason: 'vatPayer' }
  const [l1, l2, l3] = rules.flatTaxLimits
  const band1Limit = flatPct >= 80 ? l3 : flatPct >= 60 ? l2 : l1
  const band2Limit = flatPct >= 60 ? l3 : l2
  if (income <= band1Limit) return { eligible: true, band: 1, yearly: rules.flatTaxMonthly[0] * 12 }
  if (income <= band2Limit) return { eligible: true, band: 2, yearly: rules.flatTaxMonthly[1] * 12, reason: 'band2' }
  if (income <= l3) return { eligible: true, band: 3, yearly: rules.flatTaxMonthly[2] * 12, reason: 'band2' }
  return { eligible: false, band: null, yearly: 0, reason: 'over' }
}
