import type { Metadata } from 'next'
import { isIndexableLocale } from '@/lib/seo/indexable-locales'
import { LOCALES, LOCALE_DEFAULT_COUNTRY, getCountry, type Locale } from '@/lib/countries'

// Stránka s vlastním openGraph přepíše ten z layoutu celý, i s obrázkem ze souboru opengraph-image.png.
// Takové stránky proto obrázek pro sdílení přidávají ručně.
export const OG_IMAGE = { url: '/opengraph-image.png', width: 1200, height: 630, alt: 'Fakturo – Vystav fakturu. Zjisti, kdo zaplatil.' }

// Adresa stránky v daném jazyce: čeština bez prefixu, ostatní /en/…
export function localizedPath(locale: Locale, path: string): string {
  if (locale === 'cs') return path === '' ? '/' : path
  return `/${locale}${path === '/' ? '' : path}`
}

// canonical + hreflang odkazy na všechny jazykové verze. `only` omezí jazyky, kde stránka opravdu existuje.
export function alternates(locale: Locale, path: string, only: readonly Locale[] = LOCALES): Metadata['alternates'] {
  const languages: Record<string, string> = {}
  for (const l of only) {
    if (isIndexableLocale(l)) languages[l] = localizedPath(l, path)
  }
  if (only.includes('cs')) languages['x-default'] = localizedPath('cs', path)
  return { canonical: path === '/' && locale === 'cs' ? 'https://fakturo.online' : localizedPath(locale, path), languages }
}

// Země a měna, se kterou se na veřejném webu počítá pro daný jazyk (statické stránky cookie nečtou).
// Neplatný locale (boti na /wp-login.php projdou do [locale]) spadne na výchozí zemi, layout pak vrátí 404.
export function localeCountry(locale: Locale) {
  return getCountry(LOCALE_DEFAULT_COUNTRY[locale])
}
