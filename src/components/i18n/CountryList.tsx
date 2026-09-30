'use client'

import { useMemo } from 'react'
import { Check } from 'lucide-react'
import { COUNTRIES, COUNTRY_CODES, LOCALE_NATIVE_NAMES, type CountryCode, type Locale } from '@/lib/countries'
import { cn } from '@/lib/utils'
import { CountryFlag } from './CountryFlag'

// Seznam zemí: vlajka, název země v jazyce stránky, jazyk ve vlastní podobě. Česko první, zbytek podle abecedy.
export function useCountryNames(locale: Locale) {
  return useMemo(() => {
    const names = new Intl.DisplayNames([locale], { type: 'region' })
    const rest = COUNTRY_CODES.filter(c => c !== 'CZ').sort((a, b) => (names.of(a) ?? a).localeCompare(names.of(b) ?? b, locale))
    return { order: ['CZ', ...rest] as CountryCode[], nameOf: (c: CountryCode) => names.of(c) ?? c }
  }, [locale])
}

export function CountryList({ locale, selected, onSelect, className }: {
  locale: Locale
  selected: CountryCode | null
  onSelect: (code: CountryCode) => void
  className?: string
}) {
  const { order, nameOf } = useCountryNames(locale)
  return (
    <ul role="listbox" className={cn('grid gap-0.5', className)}>
      {order.map(code => {
        const on = code === selected
        return (
          <li key={code} role="option" aria-selected={on}>
            <button
              type="button"
              onClick={() => onSelect(code)}
              className={cn(
                'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors duration-150',
                on ? 'bg-slate-100' : 'hover:bg-slate-50',
              )}
            >
              <CountryFlag code={code} />
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-900">{nameOf(code)}</span>
              <span className="shrink-0 text-xs text-slate-400">{LOCALE_NATIVE_NAMES[COUNTRIES[code].locale]}</span>
              <Check className={cn('h-4 w-4 shrink-0 text-emerald-700', on ? 'opacity-100' : 'opacity-0')} />
            </button>
          </li>
        )
      })}
    </ul>
  )
}
