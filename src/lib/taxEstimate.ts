// Orientační odhad daně z příjmů a odvodů OSVČ, bez dalších slev. Pravidla pro roky 2026 a 2027.
// 2027 (ověřeno 1. 1. 2027):
// - ČSSZ: https://www.cssz.gov.cz/zmena-vyse-minimalnich-zaloh-osvc-v-roce-2024
// - VZP: https://www.vzp.cz/platci/informace/osvc/zalohy-na-pojistne/minimalni-vyse-zaloh
// - Průměrná mzda 51 663 Kč podle nařízení vlády č. 177/2026 Sb.
// - Paušální daň: tisková zpráva Finanční správy ze 3. 12. 2026
//   https://www.svaz-ucetnich.cz/aktuality/tiskova-zprava-financni-spravy-pausalni-dan-2027-nove-zalohy-a-moznost-vyuzit-rezim-eet-off
// 2026:
// Zdroje (ověřeno 22. 11. 2026):
// - ČSSZ: https://www.cssz.gov.cz/zmena-vyse-minimalnich-zaloh-osvc-v-roce-2024 (tabulka pro rok 2026)
//   a https://www.cssz.gov.cz/-/informace-pro-osvc-o-zmene-pojistneho-na-duchodove-pojisteni-od-1-7-2026:
//   minimální záloha při hlavní činnosti 5 720 Kč do června a 5 005 Kč od července (zákon č. 90/2026 Sb.).
//   Konečné roční pojistné za 2026 se ale počítá z nového minima 17 139 Kč za celý rok, zálohy
//   zaplacené navíc v lednu až červnu jsou přeplatek (ČSSZ: „nižší o 8 577 Kč při výkonu činnosti po
//   celý kalendářní rok 2026“). Začínající OSVČ 12 242 Kč, vedlejší činnost 5 387 Kč, rozhodná částka
//   117 521 Kč (https://www.cssz.gov.cz/duchodove-pojisteni-osvc-povinna-ucast).
// - VZP: https://www.vzp.cz/platci/informace/osvc/osvc-minimalni-vyse-zaloh – minimální měsíční základ
//   24 483,50 Kč, záloha 3 306 Kč. Roční pojistné = 13,5 % z dvanáctinásobku, zaokrouhleno nahoru
//   (§ 2 odst. 2 a § 3a odst. 2 zákona č. 592/1992 Sb.) = 39 664 Kč; 12 × 3 306 = 39 672 Kč jsou zálohy.
//   Vedlejší činnost při zaměstnání a státní pojištěnci minimum nemají (§ 3a odst. 3).
// Pro další roky je potřeba doplnit novou položku v RULES.

export interface TaxRules {
  year: number
  averageWage: number
  incomeTaxRate: number
  higherTaxRate: number
  higherTaxThreshold: number
  taxpayerCredit: number
  social: {
    rate: number
    baseShare: number
    maxBase: number
    // Minimální měsíční vyměřovací základ pro konečné roční pojistné při hlavní činnosti.
    minBaseMonthly: number
    // Minimální měsíční záloha platná na konci roku (text v UI).
    minMonthly: number
    // Minimální měsíční zálohy během roku po obdobích (součet months = 12).
    minAdvances: { months: number; amount: number }[]
    // Začínající OSVČ (první rok a dva následující, pokud 20 let nepodnikala).
    startingMinBaseMonthly: number
    startingMinMonthly: number
    // Vedlejší činnost: minimum při účasti a rozhodná částka zisku pro vznik účasti.
    secondaryMinBaseMonthly: number
    secondaryMinMonthly: number
    decisiveAmount: number
  }
  health: { rate: number; baseShare: number; minMonthly: number; minBaseMonthly: number }
  flatTaxMonthly: [number, number, number]
  flatTaxLimits: [number, number, number]
}

const AVERAGE_WAGE_2026 = 48_967
const AVERAGE_WAGE_2027 = 51_663

export const RULES: Record<number, TaxRules> = {
  2026: {
    year: 2026,
    averageWage: AVERAGE_WAGE_2026,
    incomeTaxRate: 0.15,
    higherTaxRate: 0.23,
    higherTaxThreshold: 36 * AVERAGE_WAGE_2026,
    taxpayerCredit: 30_840,
    // ČSSZ: vyměřovací základ = 55 % zisku, max. 48× průměrná mzda (2 350 416 Kč).
    social: {
      rate: 0.292,
      baseShare: 0.55,
      maxBase: 48 * AVERAGE_WAGE_2026,
      minBaseMonthly: 17_139,
      minMonthly: 5_005,
      minAdvances: [{ months: 6, amount: 5_720 }, { months: 6, amount: 5_005 }],
      startingMinBaseMonthly: 12_242,
      startingMinMonthly: 3_575,
      secondaryMinBaseMonthly: 5_387,
      secondaryMinMonthly: 1_574,
      decisiveAmount: 117_521,
    },
    // Zdravotní: 50 % zisku, min. vyměřovací základ = polovina průměrné mzdy.
    health: { rate: 0.135, baseShare: 0.5, minMonthly: 3_306, minBaseMonthly: AVERAGE_WAGE_2026 / 2 },
    // Paušální daň: I. pásmo 9 162 Kč od 7/2026, přeplatek za leden až červen se vrací nebo započte
    // (Finanční správa), takže za celý rok počítáme 12 × 9 162 Kč.
    flatTaxMonthly: [9_162, 16_745, 27_139],
    flatTaxLimits: [1_000_000, 1_500_000, 2_000_000],
  },
  2027: {
    year: 2027,
    averageWage: AVERAGE_WAGE_2027,
    incomeTaxRate: 0.15,
    higherTaxRate: 0.23,
    higherTaxThreshold: 36 * AVERAGE_WAGE_2027,
    taxpayerCredit: 30_840,
    social: {
      rate: 0.292,
      baseShare: 0.55,
      maxBase: 48 * AVERAGE_WAGE_2027,
      minBaseMonthly: 18_083,
      minMonthly: 5_281,
      minAdvances: [{ months: 12, amount: 5_281 }],
      startingMinBaseMonthly: 12_916,
      startingMinMonthly: 3_772,
      secondaryMinBaseMonthly: 5_683,
      secondaryMinMonthly: 1_660,
      decisiveAmount: 123_991,
    },
    health: { rate: 0.135, baseShare: 0.5, minMonthly: 3_488, minBaseMonthly: AVERAGE_WAGE_2027 / 2 },
    // Základní paušální daň bez dobrovolné přirážky za režim EET OFF.
    flatTaxMonthly: [9_661, 16_745, 27_139],
    flatTaxLimits: [1_000_000, 1_500_000, 2_000_000],
  },
}

export const LATEST_RULES_YEAR = 2027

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

// Situace OSVČ, které mění minimální pojistné:
// - main: hlavní činnost
// - starting: hlavní činnost, začínající OSVČ se sníženým minimem na sociální (25 % průměrné mzdy)
// - secondary: vedlejší činnost při zaměstnání; sociální jen nad rozhodnou částkou, zdravotní bez minima,
//   sleva na poplatníka se předpokládá uplatněná u zaměstnavatele
// - stateInsured: student nebo jiný státní pojištěnec s vedlejší činností; zdravotní bez minima
export const SITUATIONS = ['main', 'starting', 'secondary', 'stateInsured'] as const
export type Situation = (typeof SITUATIONS)[number]

export interface CalcOptions {
  situation?: Situation
  // Počet kalendářních měsíců činnosti v roce (1–12), minima se krátí poměrně.
  months?: number
}

export interface Breakdown {
  expenses: number
  profit: number
  incomeTax: number
  social: number
  health: number
  total: number
  socialAtMin: boolean
  healthAtMin: boolean
  // Vedlejší činnost se ziskem pod rozhodnou částkou: sociální pojištění se neplatí.
  socialExempt: boolean
}

const roundDown100 = (n: number) => Math.floor(n / 100) * 100
// Zaokrouhlení nahoru na celé Kč bez chyb plovoucí čárky (110 000 × 0,292 nesmí dát 32 121).
const ceilKc = (n: number) => Math.ceil(Math.round(n * 100) / 100)

export function clampMonths(months: number | undefined): number {
  if (!Number.isFinite(months)) return 12
  return Math.min(12, Math.max(1, Math.round(months as number)))
}

// Rozhodná částka se snižuje o dvanáctinu (zaokrouhlenou nahoru) za každý měsíc bez činnosti.
export function decisiveAmount(rules: TaxRules, months = 12): number {
  const m = clampMonths(months)
  return rules.social.decisiveAmount - (12 - m) * Math.ceil(rules.social.decisiveAmount / 12)
}

export function calcBreakdown(income: number, expenses: number, rules: TaxRules, options: CalcOptions = {}): Breakdown {
  const situation = options.situation ?? 'main'
  const months = clampMonths(options.months)
  const profit = Math.max(0, income - expenses)

  const taxBase = roundDown100(profit)
  const rawTax =
    rules.incomeTaxRate * Math.min(taxBase, rules.higherTaxThreshold) +
    rules.higherTaxRate * Math.max(0, taxBase - rules.higherTaxThreshold)
  const credit = situation === 'secondary' ? 0 : rules.taxpayerCredit
  const incomeTax = Math.max(0, ceilKc(rawTax - credit))

  const secondaryLike = situation === 'secondary' || situation === 'stateInsured'
  const socialExempt = secondaryLike && profit < decisiveAmount(rules, months)
  const socialMinMonthly = situation === 'starting' ? rules.social.startingMinBaseMonthly
    : secondaryLike ? rules.social.secondaryMinBaseMonthly
    : rules.social.minBaseMonthly
  const socialMinBase = socialMinMonthly * months
  const socialRaw = profit * rules.social.baseShare
  const socialBase = socialExempt ? 0 : Math.min(Math.max(socialRaw, socialMinBase), rules.social.maxBase)
  const social = ceilKc(socialBase * rules.social.rate)
  const socialAtMin = !socialExempt && socialRaw < socialMinBase

  const healthMinBase = secondaryLike ? 0 : rules.health.minBaseMonthly * months
  const healthRaw = profit * rules.health.baseShare
  const health = ceilKc(Math.max(healthRaw, healthMinBase) * rules.health.rate)
  const healthAtMin = healthMinBase > 0 && healthRaw < healthMinBase

  return { expenses, profit, incomeTax, social, health, total: incomeTax + social + health, socialAtMin, healthAtMin, socialExempt }
}

// Minimální zálohy při hlavní činnosti po celý rok. Konečné roční pojistné (calcBreakdown) může být
// nižší: sociální kvůli snížení minima od července (přeplatek za leden až červen), zdravotní o pár korun,
// protože zálohy se zaokrouhlují nahoru každý měsíc a roční pojistné jen jednou.
export function minimumAdvances(rules: TaxRules): { social: number; health: number; total: number; socialRefundH1: number } {
  const social = rules.social.minAdvances.reduce((sum, p) => sum + p.months * p.amount, 0)
  const health = 12 * rules.health.minMonthly
  const socialRefundH1 = rules.social.minAdvances.reduce((sum, p) => sum + p.months * Math.max(0, p.amount - rules.social.minMonthly), 0)
  return { social, health, total: social + health, socialRefundH1 }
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
  reason?: 'vatPayer' | 'employed' | 'band2' | 'over'
}

// Paušální daň nahrazuje daň z příjmů i obě pojištění jednou měsíční platbou. Podmínky pásem podle
// Finanční správy (§ 2a ZDP, platí pro 2025 i 2026). Předpokládáme, že všechny příjmy patří pod
// zvolený výdajový paušál (tj. aspoň 75 % příjmů):
//   I. pásmo:  do 1 mil. Kč; do 1,5 mil. Kč při paušálu 80 nebo 60 %; do 2 mil. Kč při paušálu 80 %
//   II. pásmo: do 1,5 mil. Kč; do 2 mil. Kč při paušálu 80 nebo 60 %
//   III. pásmo: do 2 mil. Kč bez ohledu na činnost
// Kdo vykonává zaměstnání, do režimu nemůže (Finanční správa, podmínky vstupu).
// Kdo splní podmínky nižšího pásma, může i do vyššího; vracíme nejnižší (nejlevnější) dostupné.
export function calcFlatTax(income: number, vatPayer: boolean, flatPct: number, rules: TaxRules, options: CalcOptions = {}): FlatTaxResult {
  const m = clampMonths(options.months)
  if (vatPayer) return { eligible: false, band: null, yearly: 0, reason: 'vatPayer' }
  // Do paušálního režimu nemůže, kdo k 1. lednu vykonává zaměstnání (kromě příjmů se srážkovou daní).
  if (options.situation === 'secondary') return { eligible: false, band: null, yearly: 0, reason: 'employed' }
  const [l1, l2, l3] = rules.flatTaxLimits
  const band1Limit = flatPct >= 80 ? l3 : flatPct >= 60 ? l2 : l1
  const band2Limit = flatPct >= 60 ? l3 : l2
  if (income <= band1Limit) return { eligible: true, band: 1, yearly: rules.flatTaxMonthly[0] * m }
  if (income <= band2Limit) return { eligible: true, band: 2, yearly: rules.flatTaxMonthly[1] * m, reason: 'band2' }
  if (income <= l3) return { eligible: true, band: 3, yearly: rules.flatTaxMonthly[2] * m, reason: 'band2' }
  return { eligible: false, band: null, yearly: 0, reason: 'over' }
}

export type OptionKey = 'actual' | 'flatExp' | 'flatTax'

export interface Estimate {
  actual: Breakdown
  flatExp: Breakdown
  flatTax: FlatTaxResult
  options: { key: OptionKey; total: number }[]
  best: { key: OptionKey; total: number }
  // Nejnižší částku má víc variant současně (typicky skutečné výdaje i paušál).
  tie: boolean
  // Shoda skutečných výdajů a paušálu proto, že pojistné je v obou na minimu a daň je nulová,
  // takže výše výdajů výsledek nemění.
  tieAtMinimum: boolean
}

export function estimate(income: number, expenses: number, flatPct: number, vatPayer: boolean, rules: TaxRules, options: CalcOptions = {}): Estimate {
  const actual = calcBreakdown(income, expenses, rules, options)
  const flatExp = calcBreakdown(income, flatExpenses(income, flatPct), rules, options)
  const flatTax = calcFlatTax(income, vatPayer, flatPct, rules, options)
  const list: { key: OptionKey; total: number }[] = [
    { key: 'actual', total: actual.total },
    { key: 'flatExp', total: flatExp.total },
  ]
  if (flatTax.eligible) list.push({ key: 'flatTax', total: flatTax.yearly })
  const min = Math.min(...list.map(o => o.total))
  const lowest = list.filter(o => o.total === min)
  const best = lowest[0]
  const tie = lowest.length > 1
  const bothBreakdownsLowest = lowest.some(o => o.key === 'actual') && lowest.some(o => o.key === 'flatExp')
  const atMin = (b: Breakdown) => b.incomeTax === 0 && (b.socialAtMin || b.socialExempt) && (b.healthAtMin || b.profit === 0)
  const tieAtMinimum = bothBreakdownsLowest && atMin(actual) && atMin(flatExp)
  return { actual, flatExp, flatTax, options: list, best, tie, tieAtMinimum }
}
