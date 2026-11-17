'use client'

import { useCallback, useEffect, useState } from 'react'
import { useLocale } from 'next-intl'
import { getPathname, usePathname, useRouter } from '@/i18n/navigation'
import { COUNTRIES, COUNTRY_COOKIE, LOCALE_COOKIE, LOCALE_DEFAULT_COUNTRY, isCountryCode, type CountryCode, type Locale } from '@/lib/countries'
import { languageSwitchHref } from '@/lib/seo/landing-routes'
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
  const country: CountryCode = account?.code ?? chosen ?? LOCALE_DEFAULT_COUNTRY[locale]

  const apply = useCallback(async (code: CountryCode, lang?: Locale) => {
    const target = lang ?? COUNTRIES[code].locale
    // Pouze vědomá změna uvnitř aplikace upravuje účet. Výběr jazyka na veřejném
    // webu ani zavření úvodního okna nesmí přepsat uloženou zemi podnikání.
    if (account) {
      const response = await fetch('/api/settings/country', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ country: code, locale: target }),
      })
      if (!response.ok) throw new Error('COUNTRY_SAVE_FAILED')
    }
    document.cookie = `${COUNTRY_COOKIE}=${code}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`
    document.cookie = `${LOCALE_COOKIE}=${target}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`
    setChosen(code)
    window.dispatchEvent(new Event(COUNTRY_CHOSEN_EVENT))
    if (target !== locale) {
      // next-intl's client router forces /cs/ before redirecting to the default
      // locale. The RSC redirect drops fragments; navigate to the canonical URL
      // directly so returning to Czech preserves the current settings section.
      window.location.replace(getPathname({ locale: target, href: languageSwitchHref(target, pathname, `${window.location.search}${window.location.hash}`) }))
    }
    else router.refresh()
  }, [account, locale, pathname, router])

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
