import { LOCALES, type Locale } from '@/lib/countries'

// Flip a locale to true when its public content is ready for indexing.
export const LOCALE_INDEXABLE: Record<Locale, boolean> = {
  cs: true,
  en: true,
  sk: false,
  de: false,
  es: false,
  fr: false,
  it: false,
  nl: false,
  pl: false,
  pt: false,
}

export const INDEXABLE_LOCALES: readonly Locale[] = LOCALES.filter(locale => LOCALE_INDEXABLE[locale])

export function isIndexableLocale(locale: Locale): boolean {
  return LOCALE_INDEXABLE[locale]
}
