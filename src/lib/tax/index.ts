import type { CountryCode } from '@/lib/countries'
import type { TaxModule } from './types'
import { GB, IE, US } from './anglo'
import { AT, DE, PL, SK } from './central'
import { ES, FR, IT, NL, PT } from './western'

export type { TaxLine, TaxModule, TaxOption, TaxResult } from './types'

// Odhad daní pro země mimo Česko (Česko má vlastní kalkulačku s paušály a paušální daní).
export const TAX_MODULES: Partial<Record<CountryCode, TaxModule>> = {
  SK, US, GB, IE, DE, AT, FR, ES, IT, PL, NL, PT,
}

export function taxModuleFor(code: CountryCode): TaxModule | null {
  return TAX_MODULES[code] ?? null
}

// Výchozí volby modulu = první hodnota každé volby.
export function defaultOptions(m: TaxModule): Record<string, string> {
  return Object.fromEntries((m.options ?? []).map(o => [o.key, o.values[0]]))
}
