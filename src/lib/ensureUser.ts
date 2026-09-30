import { cookies } from 'next/headers'
import { currentUser } from '@clerk/nextjs/server'
import { createServiceClient } from '@/lib/supabase'
import { COUNTRIES, COUNTRY_COOKIE, isCountryCode } from '@/lib/countries'

// Nový účet dostane zemi a jazyk, které si člověk vybral na webu (cookie), jinak Česko.
export function regionForNewUser(): { country: string; locale: string } {
  const c = cookies().get(COUNTRY_COOKIE)?.value
  const country = isCountryCode(c) ? c : 'CZ'
  return { country, locale: COUNTRIES[country].locale }
}

// Založí řádek uživatele. Kdyby databáze ještě neměla sloupce country/locale (migrace 13), založí ho bez nich.
export async function insertUser(row: { id: string; email: string; full_name: string | null }) {
  const db = createServiceClient()
  const { error } = await db.from('users').insert({ ...row, ...regionForNewUser() })
  if (error && /country|locale/.test(error.message)) await db.from('users').insert(row)
}

export async function ensureUser(userId: string) {
  const db = createServiceClient()
  const { data } = await db.from('users').select('id').eq('id', userId).single()
  if (!data) {
    const u = await currentUser()
    await insertUser({
      id: userId,
      email: u?.emailAddresses[0]?.emailAddress ?? '',
      full_name: `${u?.firstName ?? ''} ${u?.lastName ?? ''}`.trim(),
    })
  }
}
