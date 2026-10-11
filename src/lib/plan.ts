import { createServiceClient } from '@/lib/supabase'
import { getEffectivePlan } from '@/lib/stripe'
import { FREE_CLIENT_LIMIT } from './plan-limits'

export type Plan = 'free' | 'start' | 'pro'

export function isPro(plan: string | null | undefined): boolean {
  return plan === 'pro'
}

export function isPaid(plan: string | null | undefined): boolean {
  return plan === 'start' || plan === 'pro'
}

// Sdílené načtení efektivního plánu (řeší i vlastníka appky, co má natvrdo pro
// bez ohledu na Stripe — viz getEffectivePlan) — používají to API routy, co
// potřebují jen plán a nemají jinak žádný jiný důvod tahat users řádek.
export async function getUserPlan(userId: string): Promise<string> {
  const db = createServiceClient()
  const { data } = await db.from('users').select('plan, email').eq('id', userId).single()
  return getEffectivePlan(data?.plan ?? 'free', data?.email)
}

type ClientRef = { client_name?: string | null; client_ico?: string | null }

// Odběratel faktury jako klíč: podle IČO, bez IČO podle jména
function clientKey(c: ClientRef): string | null {
  const ico = c.client_ico?.trim()
  if (ico) return `ico:${ico}`
  const name = c.client_name?.trim().toLowerCase()
  return name ? `name:${name}` : null
}

// Různí odběratelé na fakturách uživatele. Free plán má faktur neomezeně, ale jen pro FREE_CLIENT_LIMIT odběratelů.
// ponytail: projde všechny faktury uživatele — u Free účtů je jich málo; při růstu počítat v DB
export async function invoicedClients(userId: string, excludeInvoiceId?: string): Promise<Set<string>> {
  const db = createServiceClient()
  let query = db.from('invoices').select('client_name, client_ico').eq('user_id', userId)
  if (excludeInvoiceId) query = query.neq('id', excludeInvoiceId)
  const { data } = await query
  return distinctClients(data ?? [])
}

export function distinctClients(rows: ClientRef[]): Set<string> {
  return new Set(rows.map(clientKey).filter((k): k is string => k !== null))
}

/** Free plán: přidal by tenhle odběratel šestého (nového) klienta? */
export async function freeClientLimitHit(userId: string, client: ClientRef, excludeInvoiceId?: string): Promise<boolean> {
  const key = clientKey(client)
  if (!key) return false
  const clients = await invoicedClients(userId, excludeInvoiceId)
  return !clients.has(key) && clients.size >= FREE_CLIENT_LIMIT
}

export { FREE_CLIENT_LIMIT }
