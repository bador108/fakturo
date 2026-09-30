import { cache } from 'react'
import { createServiceClient } from '@/lib/supabase'
import { getCountry, isLocale, type CountryConfig, type Locale } from '@/lib/countries'

export interface UserRegion {
  country: CountryConfig
  locale: Locale
}

// Země a jazyk uživatele z databáze (jednou za požadavek). Bez sloupců (před migrací 13) = Česko.
export const getUserRegion = cache(async (userId: string): Promise<UserRegion> => {
  const db = createServiceClient()
  const { data } = await db.from('users').select('*').eq('id', userId).single()
  const row = data as { country?: string; locale?: string } | null
  return { country: getCountry(row?.country), locale: isLocale(row?.locale) ? row.locale : 'cs' }
})
