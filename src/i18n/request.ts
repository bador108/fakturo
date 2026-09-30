import { getRequestConfig } from 'next-intl/server'
import { hasLocale } from 'next-intl'
import { LOCALE_DEFAULT_COUNTRY } from '@/lib/countries'
import { routing } from './routing'
import { loadMessages } from './messages'

const TIME_ZONES: Record<string, string> = {
  CZ: 'Europe/Prague', SK: 'Europe/Bratislava', US: 'America/New_York', DE: 'Europe/Berlin', FR: 'Europe/Paris',
  ES: 'Europe/Madrid', IT: 'Europe/Rome', PL: 'Europe/Warsaw', NL: 'Europe/Amsterdam', PT: 'Europe/Lisbon',
}

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale
  return {
    locale,
    messages: await loadMessages(locale),
    timeZone: TIME_ZONES[LOCALE_DEFAULT_COUNTRY[locale]] ?? 'Europe/Prague',
  }
})
