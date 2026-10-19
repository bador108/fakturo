import type { InvoiceDraft } from './types'

const getDatabase = async () => (await import('@/lib/supabase')).createServiceClient()
export type InvoiceDatabase = typeof getDatabase
export class InvoiceContextError extends Error {
  constructor(public code: 'AMBIGUOUS_CLIENT' | 'CLIENT_NOT_FOUND' | 'SENDER_REQUIRED' | 'INVOICE_DATABASE_UNAVAILABLE', public candidates: { name: string; ico: string; city: string }[] = []) { super(code) }
}
const clientFields = 'id,name,ico,dic,address,city,zip,country,email'
const normalized = (value: unknown) => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(new RegExp('[^\\p{L}\\p{N}]+', 'gu'), ' ').trim()

// The model supplies only a reference. Every saved contact field comes from an owned row.
export async function resolveInvoiceCustomer(draft: InvoiceDraft, userId: string, getDb: InvoiceDatabase = getDatabase): Promise<{ draft: InvoiceDraft; customer: Record<string, unknown> | null }> {
  const db = await getDb()
  let query = db.from('clients').select(clientFields, { count: 'exact' }).eq('user_id', userId)
  if (draft.client_id) query = query.eq('id', draft.client_id)
  else if (draft.client_ico) query = query.eq('ico', draft.client_ico)
  else {
    const term = draft.client_name.replace(/[%_\\]/g, '').slice(0, 100).trim()
    if (!term) throw new InvoiceContextError('CLIENT_NOT_FOUND')
    query = query.ilike('name', `%${term}%`)
  }
  const { data, error, count } = await query.order('name', { ascending: true }).order('id', { ascending: true }).limit(11)
  if (error) throw new InvoiceContextError('INVOICE_DATABASE_UNAVAILABLE')
  let matches = (data ?? []) as unknown as Record<string, unknown>[]
  const exact = matches.filter(row => normalized(row.name) === normalized(draft.client_name))
  const truncated = typeof count === 'number' && count > matches.length
  if (!truncated && !draft.client_id && !draft.client_ico && exact.length) matches = exact
  if (!truncated && matches.length > 1 && draft.client_city) {
    const city = matches.filter(row => normalized(row.city) === normalized(draft.client_city))
    if (city.length === 1) matches = city
  }
  if (matches.length > 1 || truncated) throw new InvoiceContextError('AMBIGUOUS_CLIENT', matches.slice(0, 10).map(row => ({ name: String(row.name ?? ''), ico: String(row.ico ?? ''), city: String(row.city ?? '') })))
  if (!matches.length) {
    // A new recipient needs identifying information. Never silently substitute an unknown ID.
    if (draft.client_id || (!draft.client_ico && !(draft.client_address && draft.client_city))) throw new InvoiceContextError('CLIENT_NOT_FOUND')
    return { draft, customer: null }
  }
  const customer = matches[0]
  const resolved = { ...draft, client_id: String(customer.id), client_name: String(customer.name) }
  for (const field of ['ico', 'dic', 'address', 'city', 'zip', 'country', 'email'] as const) {
    const key = `client_${field}` as const
    if (typeof customer[field] === 'string' && customer[field]) resolved[key] = customer[field] as string
    else delete resolved[key]
  }
  return { draft: resolved, customer }
}

export async function invoiceSender(userId: string, getDb: InvoiceDatabase = getDatabase): Promise<Record<string, unknown>> {
  const db = await getDb()
  const { data, error } = await db.from('sender_profiles').select('id,name,address,city,zip,country,ico,dic,bank_account,iban,email,phone,is_default').eq('user_id', userId).order('is_default', { ascending: false }).order('id', { ascending: true }).limit(2)
  if (error) throw new InvoiceContextError('INVOICE_DATABASE_UNAVAILABLE')
  const rows = (data ?? []) as unknown as Record<string, unknown>[]
  const profile = rows.find(row => row.is_default === true) ?? (rows.length === 1 ? rows[0] : null)
  if (!profile?.name) throw new InvoiceContextError('SENDER_REQUIRED')
  return profile
}
