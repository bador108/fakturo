'use client'

import { useCallback, useEffect, useState } from 'react'
import { useLocale } from 'next-intl'
import { usePathname, useRouter } from '@/i18n/navigation'
import { COUNTRIES, COUNTRY_COOKIE, LOCALE_DEFAULT_COUNTRY, isCountryCode, type CountryCode, type Locale } from '@/lib/countries'
import { useAccountCountry } from './AppCountry'

export const COUNTRY_CHOSEN_EVENT = 'fakturo:country-chosen'

export function readCookie(name: string): string | null {
  const m = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`))
  return m ? decodeURIComponent(m[1]) : null
}

// Aktuální země (cookie, jinak výchozí pro jazyk stránky) a přepnutí země = jazyk + uložení k účtu.
export function useCountry() {
  const locale = useLocale() as Locale
  const router = useRouter()
  const pathname = usePathname()
  const [chosen, setChosen] = useState<CountryCode | null>(null)
  const [ready, setReady] = useState(false)
  const account = useAccountCountry()

  useEffect(() => {
    const read = () => {
      const c = readCookie(COUNTRY_COOKIE)
      setChosen(isCountryCode(c) ? c : null)
    }
    read()
    setReady(true)
    // Víc instancí (výběr při první návštěvě, přepínač v liště) drží stejnou zemi.
    window.addEventListener(COUNTRY_CHOSEN_EVENT, read)
    return () => window.removeEventListener(COUNTRY_CHOSEN_EVENT, read)
  }, [])

  // V appce platí země uložená u účtu, na webu cookie (jinak výchozí země jazyka stránky)
  const country: CountryCode = account?.code ?? (chosen && COUNTRIES[chosen].locale === locale ? chosen : LOCALE_DEFAULT_COUNTRY[locale])

  const apply = useCallback(async (code: CountryCode, lang?: Locale) => {
    document.cookie = `${COUNTRY_COOKIE}=${code}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`
    setChosen(code)
    window.dispatchEvent(new Event(COUNTRY_CHOSEN_EVENT))
    const target = lang ?? COUNTRIES[code].locale
    // Přihlášenému se země uloží k účtu (daně, faktury); počkat na uložení, ať obnovená appka už počítá
    // s novou zemí. Nepřihlášenému stačí cookie — volání by jen skončilo chybou (veřejný web Clerk nenačítá,
    // přihlášení poznáme podle jeho cookie __client_uat, „0“ = odhlášen).
    const uat = readCookie('__client_uat')
    if (uat && uat !== '0') {
      await fetch('/api/settings/country', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ country: code, locale: target }),
      }).catch(() => {})
    }
    if (target !== locale) router.replace(pathname, { locale: target })
    else router.refresh()
  }, [locale, pathname, router])

  return { country, chosen, ready, apply, locale }
}

export function suggestCountry(fallback: CountryCode): CountryCode {
  const geo = readCookie('fakturo_geo')
  if (isCountryCode(geo)) return geo
  for (const tag of navigator.languages ?? [navigator.language]) {
    const [lang, region] = tag.split('-')
    const up = region?.toUpperCase()
    if (isCountryCode(up)) return up
    const byLang = (Object.keys(LOCALE_DEFAULT_COUNTRY) as Locale[]).find(l => l === lang.toLowerCase())
    if (byLang) return LOCALE_DEFAULT_COUNTRY[byLang]
  }
  return fallback
}
