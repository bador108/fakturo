'use client'

import { useMemo } from 'react'
import { useLocale } from 'next-intl'
import { COUNTRIES, LOCALE_DEFAULT_COUNTRY, type Locale } from '@/lib/countries'
import { demoAmount, formatMoney } from '@/lib/money'

// Čísla, data a měsíce v ukázkách appky podle jazyka stránky: v angličtině dolary a „Sep 24, 2026“,
// v češtině Kč a „24. 9. 2026“. Částky jsou v Kč a přepočtou se na uvěřitelné částky v měně země.
export function useDemoLocale() {
  const locale = useLocale() as Locale
  return useMemo(() => {
    const country = COUNTRIES[LOCALE_DEFAULT_COUNTRY[locale]]
    const fmt = country.formatLocale
    const monthFmt = new Intl.DateTimeFormat(fmt, { month: 'short' })
    const dateFmt = new Intl.DateTimeFormat(fmt)
    return {
      locale,
      country,
      money: (czk: number, decimals: 0 | 2 = 2) => formatMoney(demoAmount(czk, country.currency), country.currency, fmt, decimals),
      // Bez převodu — pro plynulé animace (hodnota mezi 0 a cílem)
      moneyRaw: (value: number, decimals: 0 | 2 = 2) => formatMoney(value, country.currency, fmt, decimals),
      amount: (czk: number) => demoAmount(czk, country.currency),
      date: (y: number, m: number, d: number) => dateFmt.format(new Date(y, m - 1, d)),
      // Posledních 12 měsíců končících zářím (jak je v ukázce)
      months: Array.from({ length: 12 }, (_, i) => monthFmt.format(new Date(2025, 9 + i, 1)).replace('.', '')),
    }
  }, [locale])
}
