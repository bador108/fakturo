'use client'

import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { useLocale } from 'next-intl'
import { COUNTRIES, LOCALE_DEFAULT_COUNTRY, getCountry, type CountryConfig, type Locale } from '@/lib/countries'
import { formatCurrency, formatDate } from '@/lib/utils'

const Ctx = createContext<CountryConfig | null>(null)

// Země přihlášeného uživatele (z databáze) pro celou appku: DPH, označení IČO/DIČ, formát čísel a dat.
export function AppCountryProvider({ country, children }: { country: string | null; children: ReactNode }) {
  return <Ctx.Provider value={getCountry(country)}>{children}</Ctx.Provider>
}

// Země z účtu, jen uvnitř appky (mimo ni null — veřejný web jede podle cookie)
export function useAccountCountry(): CountryConfig | null {
  return useContext(Ctx)
}

export function useAppCountry(): CountryConfig {
  const fromCtx = useContext(Ctx)
  const locale = useLocale() as Locale
  return fromCtx ?? COUNTRIES[LOCALE_DEFAULT_COUNTRY[locale]]
}

// Formátování částek a dat podle země uživatele (24 850,00 Kč × $24,850.00).
export function useFormat() {
  const country = useAppCountry()
  return useMemo(() => ({
    country,
    money: (amount: number, currency: string = country.currency) => formatCurrency(amount, currency, country.formatLocale),
    // Bez haléřů/centů — grafy a velká čísla
    money0: (amount: number, currency: string = country.currency) =>
      new Intl.NumberFormat(country.formatLocale, { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount),
    date: (iso: string) => formatDate(iso, country.formatLocale),
    number: (n: number, digits = 0) => new Intl.NumberFormat(country.formatLocale, { maximumFractionDigits: digits }).format(n),
  }), [country])
}
