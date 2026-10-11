import type { Metadata } from 'next'
import { LOCALES, LOCALE_DEFAULT_COUNTRY, getCountry, type Locale } from '@/lib/countries'

// Adresa stránky v daném jazyce: čeština bez prefixu, ostatní /en/…
export function localizedPath(locale: Locale, path: string): string {
  if (locale === 'cs') return path
  return `/${locale}${path === '/' ? '' : path}`
}

// canonical + hreflang odkazy na všechny jazykové verze. `only` omezí jazyky, kde stránka opravdu existuje.
export function alternates(locale: Locale, path: string, only: readonly Locale[] = LOCALES): Metadata['alternates'] {
  const languages: Record<string, string> = {}
  for (const l of only) languages[l] = localizedPath(l, path)
  languages['x-default'] = localizedPath(only.includes('en') ? 'en' : only[0], path)
  return { canonical: localizedPath(locale, path), languages }
}

// Země a měna, se kterou se na veřejném webu počítá pro daný jazyk (statické stránky cookie nečtou).
// Neplatný locale (boti na /wp-login.php projdou do [locale]) spadne na výchozí zemi, layout pak vrátí 404.
export function localeCountry(locale: Locale) {
  return getCountry(LOCALE_DEFAULT_COUNTRY[locale])
}
