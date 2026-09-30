import type { CountryCode } from '@/lib/countries'

// Orientační odhad daně z příjmů a odvodů OSVČ / freelancera podle země (mimo Česko — to má
// podrobnější kalkulačku v lib/taxEstimate.ts). Každá země má jeden „typický“ model: samostatně
// výdělečná osoba, hlavní činnost, svobodná/ý, bez dětí a dalších odpočtů. Popisky řádků a poznámek
// jsou klíče do překladů taxEstimate.*.

export type TaxLineKey =
  | 'incomeTax' | 'selfEmployment' | 'nationalInsurance' | 'usc' | 'prsi'
  | 'social' | 'health' | 'care' | 'solidarity' | 'pension' | 'otherSocial' | 'substituteTax'

export interface TaxLine {
  key: TaxLineKey
  amount: number
}

// Volba, která mění výpočet (režim zdanění, druh činnosti). Hodnoty jsou klíče překladů.
export interface TaxOption {
  key: string
  values: string[]
}

export interface TaxInput {
  income: number
  expenses: number
  options: Record<string, string>
}

export interface TaxResult {
  lines: TaxLine[]
  total: number
  profit: number
  // Příjmy nad limitem zvoleného režimu — výsledek je jen hrubý (klíč poznámky)
  outOfScope?: string
}

export interface TaxModule {
  country: CountryCode
  year: number
  options?: TaxOption[]
  // Režimy, kde se daň počítá z tržeb a skutečné výdaje nehrají roli (mikropodnik, forfettario…)
  ignoresExpenses?: (options: Record<string, string>) => boolean
  // Klíče poznámek k modelu (co odhad nezahrnuje)
  notes: string[]
  sources: { label: string; url: string }[]
  estimate: (input: TaxInput) => TaxResult
}

// Progresivní sazby: [horní hranice pásma, sazba]; poslední pásmo má hranici Infinity.
export type Brackets = [number, number][]

export function progressive(amount: number, brackets: Brackets): number {
  let tax = 0
  let lower = 0
  for (const [upper, rate] of brackets) {
    if (amount <= lower) break
    tax += (Math.min(amount, upper) - lower) * rate
    lower = upper
  }
  return tax
}

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

// Sečte řádky, zaokrouhlí na celé jednotky měny a vynechá nulové.
export function result(profit: number, lines: TaxLine[], outOfScope?: string): TaxResult {
  const rounded = lines.map(l => ({ ...l, amount: Math.max(0, Math.round(l.amount)) }))
  return {
    profit: Math.round(profit),
    lines: rounded,
    total: rounded.reduce((a, l) => a + l.amount, 0),
    outOfScope,
  }
}
