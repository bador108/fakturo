import { defineRouting } from 'next-intl/routing'
import { DEFAULT_LOCALE, LOCALES } from '@/lib/countries'

// Čeština zůstává na původních adresách bez prefixu (/cenik), ostatní jazyky mají prefix (/en/cenik).
// Jazyk se nehádá z hlavičky prohlížeče — o jazyku rozhoduje výběr země (cookie), viz middleware.
export const routing = defineRouting({
  locales: LOCALES,
  defaultLocale: DEFAULT_LOCALE,
  localePrefix: 'as-needed',
  localeDetection: false,
  localeCookie: false,
  alternateLinks: false,
})
