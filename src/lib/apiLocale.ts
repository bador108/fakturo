import { getTranslations } from 'next-intl/server'
import { isLocale, type Locale } from '@/lib/countries'

// Jazyk požadavku na API: stránka, ze které fetch přišel (Referer /en/…), jinak čeština.
// Díky tomu chybové hlášky z API sedí s jazykem stránky, aniž by je musel posílat každý fetch.
export function requestLocale(req: Request): Locale {
  const ref = req.headers.get('referer')
  if (ref) {
    try {
      const seg = new URL(ref).pathname.split('/')[1]
      if (isLocale(seg)) return seg
    } catch {}
  }
  return 'cs'
}

// Překlady hlášek API (jmenný prostor „api“) v jazyce stránky, ze které požadavek přišel.
export function apiT(req: Request) {
  return getTranslations({ locale: requestLocale(req), namespace: 'api' })
}
