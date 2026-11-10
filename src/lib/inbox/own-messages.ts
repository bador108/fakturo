// Osobní schránka „Zprávy“: jen zprávy přihlášeného uživatele s Fakturem.
// Service-role klient obchází RLS, proto se tady filtruje vždy na serveru
// a výsledek se ještě jednou přefiltruje — cizí zpráva se nesmí vrátit nikdy.

export const OWN_MESSAGES_LIMIT = 100

export type OwnMessageSource = 'contact' | 'support' | 'import'

export interface OwnMessage {
  id: string
  source: OwnMessageSource
  subject: string
  message: string
  created_at: string
}

interface InboxRow {
  id: string
  source: string
  category: string | null
  email: string | null
  user_id: string | null
  subject: string
  message: string
  created_at: string
}

type QueryResult = { data: InboxRow[] | null; error: unknown }

// Jen to, co z Supabase klienta potřebujeme — v testech stačí jednoduchá náhrada.
export interface InboxQuery extends PromiseLike<QueryResult> {
  select(columns: string): InboxQuery
  eq(column: string, value: string): InboxQuery
  is(column: string, value: null): InboxQuery
  ilike(column: string, pattern: string): InboxQuery
  order(column: string, options: { ascending: boolean }): InboxQuery
  limit(count: number): InboxQuery
}
export interface InboxDb { from(table: 'inbox_messages'): InboxQuery }

const COLUMNS = 'id, source, category, email, user_id, subject, message, created_at'
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** ILIKE bez zástupných znaků: % a _ v e-mailu se berou doslova. */
export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, ch => `\\${ch}`)
}

function normalEmail(email?: string | null): string | null {
  const value = email?.trim().toLowerCase() ?? ''
  return EMAIL.test(value) ? value : null
}

/**
 * Patří řádek přihlášenému uživateli?
 * - zpráva z aplikace (podpora, převod dat) má user_id = Clerk userId;
 * - kontaktní formulář ukládá jen e-mail — bereme ho, jen když nemá user_id
 *   a e-mail se shoduje s e-mailem účtu.
 */
export function isOwnMessage(row: Pick<InboxRow, 'user_id' | 'source' | 'email'>, userId: string, email: string | null): boolean {
  if (!userId) return false
  if (row.user_id) return row.user_id === userId
  return row.source === 'contact' && !!email && normalEmail(row.email) === email
}

function sourceOf(row: InboxRow): OwnMessageSource {
  if (row.source === 'contact') return 'contact'
  return row.category === 'import' ? 'import' : 'support'
}

export async function loadOwnMessages(db: InboxDb, { userId, email }: { userId: string | null | undefined; email?: string | null }): Promise<OwnMessage[]> {
  if (!userId) return []
  const accountEmail = normalEmail(email)

  const byUser = db.from('inbox_messages').select(COLUMNS)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(OWN_MESSAGES_LIMIT)
  const byEmail: PromiseLike<QueryResult> = accountEmail
    ? db.from('inbox_messages').select(COLUMNS)
      .is('user_id', null)
      .eq('source', 'contact')
      .ilike('email', escapeLike(accountEmail))
      .order('created_at', { ascending: false })
      .limit(OWN_MESSAGES_LIMIT)
    : Promise.resolve({ data: [], error: null })

  const [own, contact] = await Promise.all([byUser, byEmail])
  if (own.error || contact.error) throw new Error('INBOX_QUERY_FAILED')

  const seen = new Set<string>()
  return [...(own.data ?? []), ...(contact.data ?? [])]
    .filter(row => isOwnMessage(row, userId, accountEmail))
    .filter(row => !seen.has(row.id) && !!seen.add(row.id))
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
    .slice(0, OWN_MESSAGES_LIMIT)
    .map(row => ({ id: row.id, source: sourceOf(row), subject: row.subject, message: row.message, created_at: row.created_at }))
}
