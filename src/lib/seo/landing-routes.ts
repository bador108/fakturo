import { isCsOnlyPath } from './cs-only-paths'
export { isCsOnlyPath }
export const LANDING_LOCALES = ['cs', 'en'] as const
export type LandingLocale = typeof LANDING_LOCALES[number]
export const LANDING_SLUGS = [
  'faktura-online-zdarma',
] as const
export type LandingSlug = typeof LANDING_SLUGS[number]

/**
 * Adresa, kam přepínač jazyka pošle návštěvníka. Vstupní stránky existují jen česky a anglicky,
 * pro ostatní jazyky by /de/faktura-online-zdarma skončilo přesměrováním, proto jdou na domovskou stránku jazyka.
 * `pathname` je cesta bez jazykové předpony (jak ji vrací next-intl).
 */
export function languageSwitchHref(targetLocale: string, pathname: string, suffix = ''): string {
  const bare = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname
  if (isCsOnlyPath(bare) && targetLocale !== 'cs') return '/'
  const isLanding = LANDING_SLUGS.some(slug => bare === `/${slug}`)
  const hasLanding = LANDING_LOCALES.some(locale => locale === targetLocale)
  return isLanding && !hasLanding ? '/' : `${pathname}${suffix}`
}
