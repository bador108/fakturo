import type { ModelAction } from './types'
import { APP_AREAS } from './tasks'
import { TaskError } from './task-server'
import { FINANCIAL_SUMMARY_LIMIT, financialWindow, summarizeExpenses, summarizeTaxInputs } from './account-summary'

const getDatabase = async () => (await import('@/lib/supabase')).createServiceClient()
const getPlan = async (userId: string) => (await import('@/lib/plan')).getUserPlan(userId)
interface Dependencies { getDb?: typeof getDatabase; getPlan?: typeof getPlan; now?: () => Date }
const CLIENT_PAGE_SIZE = 25
const MAX_CLIENT_OFFSET = 10_000
const areas = {
  invoices: { table: 'invoices', fields: 'id,invoice_number,client_name,client_email,status,issue_date,due_date,total,currency,invoice_type', order: 'issue_date', search: 'client_name' },
  clients: { table: 'clients', fields: 'id,name,ico,dic,address,city,zip,country,email,phone', order: 'name', search: 'name' },
  expenses: { table: 'expenses', fields: 'id,vendor,description,amount,currency,date,category,vat_claimable', order: 'date', search: 'vendor' },
  recurring: { table: 'recurring_invoices', fields: 'id,name,client_name,next_date,recurrence,is_active', order: 'next_date', search: 'name' },
  templates: { table: 'item_templates', fields: 'id,name,description,unit,unit_price', order: 'name', search: 'name' },
  notifications: { table: 'notifications', fields: 'id,title,message,type,read,created_at', order: 'created_at', search: 'title' },
} as const
export function periodStart(period: ModelAction['period'], now = new Date()): string | null {
  if (!period || period === 'all') return null
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague' }).format(now)
  const [year, month] = today.split('-').map(Number)
  return period === 'this_year' ? `${year}-01-01` : period === 'last_month' ? new Date(Date.UTC(year, month - 2, 1)).toISOString().slice(0, 10) : `${today.slice(0, 7)}-01`
}
export async function readAccount(action: ModelAction, userId: string | null, deps: Dependencies = {}): Promise<unknown | null> {
  if (!userId) return null
  if (!action.area || !APP_AREAS.includes(action.area)) throw new TaskError('INVALID_TASK')
  const clientListing = action.area === 'clients' && !action.id
  const offset = action.offset ?? 0
  if (!Number.isInteger(offset) || offset < 0 || offset > MAX_CLIENT_OFFSET || (offset !== 0 && !clientListing)) throw new TaskError('INVALID_TASK')
  const plan = await (deps.getPlan ?? getPlan)(userId)
  if (['expenses', 'expense_summary', 'tax_inputs'].includes(action.area) && !['start', 'pro'].includes(plan)) return { error: 'START_REQUIRED', area: action.area }
  if (['recurring', 'templates'].includes(action.area) && plan !== 'pro') return { error: 'PRO_REQUIRED', area: action.area }
  const db = await (deps.getDb ?? getDatabase)()
  if (action.area === 'expense_summary' || action.area === 'tax_inputs') {
    // Aggregates are period-wide. Never silently ignore a record or name/status filter.
    if (action.id || action.query || (action.status && action.status !== 'all')) throw new TaskError('INVALID_TASK')
    const window = financialWindow(action.period ?? (action.area === 'tax_inputs' ? 'this_year' : 'this_month'), (deps.now ?? (() => new Date()))())
    let expenseQuery = db.from('expenses').select('amount,currency,date,category', { count: 'exact' }).eq('user_id', userId).lt('date', window.endExclusive)
    if (window.start) expenseQuery = expenseQuery.gte('date', window.start)
    expenseQuery = expenseQuery.order('date', { ascending: false }).order('id', { ascending: false }).limit(FINANCIAL_SUMMARY_LIMIT)
    if (action.area === 'expense_summary') return summarizeExpenses(await expenseQuery, window)
    let invoiceQuery = db.from('invoices').select('status,subtotal,currency,issue_date,invoice_type', { count: 'exact' }).eq('user_id', userId).in('status', ['paid', 'sent', 'overdue']).in('invoice_type', ['faktura', 'opravny']).lt('issue_date', window.endExclusive)
    if (window.start) invoiceQuery = invoiceQuery.gte('issue_date', window.start)
    invoiceQuery = invoiceQuery.order('issue_date', { ascending: false }).order('id', { ascending: false }).limit(FINANCIAL_SUMMARY_LIMIT)
    const [invoices, expenses] = await Promise.all([invoiceQuery, expenseQuery])
    return summarizeTaxInputs(invoices, expenses, window)
  }
  if (action.area === 'profile') {
    const [user, profiles] = await Promise.all([
      db.from('users').select('full_name,country,locale,reminder_days,reminder_tone').eq('id', userId).maybeSingle(),
      db.from('sender_profiles').select('id,name,address,city,zip,country,ico,dic,email,phone,is_default').eq('user_id', userId).limit(10),
    ])
    if (user.error || profiles.error) throw new TaskError('DATABASE_UNAVAILABLE', 503)
    return { authenticated: true, plan, preferences: user.data, sender_profiles: profiles.data, note: 'Do not ask this user to register or sign in.' }
  }
  if (action.area === 'summary') {
    let query = db.from('invoices').select('status,total,currency,issue_date', { count: 'exact' }).eq('user_id', userId).in('status', ['sent', 'paid', 'overdue']).in('invoice_type', ['faktura', 'zalohova', 'opravny'])
    const start = periodStart(action.period ?? 'this_month')
    if (start) query = query.gte('issue_date', start)
    if (action.period === 'last_month') query = query.lt('issue_date', periodStart('this_month')!)
    const { data, error, count } = await query.order('issue_date', { ascending: false }).limit(1000)
    if (error) throw new TaskError('DATABASE_UNAVAILABLE', 503)
    const totals: Record<string, { billed: number; paid: number; unpaid: number }> = Object.create(null)
    for (const row of data ?? []) {
      const amount = Number(row.total)
      if (!Number.isFinite(amount) || typeof row.currency !== 'string' || !/^[A-Z]{3}$/.test(row.currency)) throw new TaskError('DATABASE_UNAVAILABLE', 503)
      const group = totals[row.currency] ??= { billed: 0, paid: 0, unpaid: 0 }
      group.billed += amount
      group[row.status === 'paid' ? 'paid' : 'unpaid'] += amount
    }
    for (const group of Object.values(totals)) for (const key of ['billed', 'paid', 'unpaid'] as const) {
      if (!Number.isFinite(group[key])) throw new TaskError('DATABASE_UNAVAILABLE', 503)
      group[key] = Math.round(group[key] * 100) / 100
    }
    return { period: action.period ?? 'this_month', start, count, totals, truncated: typeof count !== 'number' || count > (data?.length ?? 0), note: 'Currencies are separate. Drafts, cancelled documents, quotes and payment tax receipts (DDPP) are excluded, consistently with the dashboard. These are gross invoice amounts, not taxable profit. If truncated=true, amounts cover only the latest 1000 records: explicitly state this limitation; never describe them as complete totals.' }
  }
  const spec = areas[action.area]
  const fields = action.area === 'invoices' && action.id ? `${spec.fields},vat_payer,notes,invoice_items(description,quantity,unit,unit_price,vat_rate,position)` : spec.fields
  let query = db.from(spec.table).select(fields, { count: 'exact' }).eq('user_id', userId)
  if (action.id) query = query.eq('id', action.id)
  else if (action.query) {
    const term = action.query.replace(/[%_\\]/g, '').slice(0, 100)
    const column = action.area === 'invoices' && /^\d[\w/-]*$/.test(term) ? 'invoice_number' : spec.search
    if (term) query = query.ilike(column, `%${term}%`)
  }
  if (action.area === 'invoices') {
    if (action.status === 'paid') query = query.eq('status', 'paid')
    if (action.status === 'unpaid' || action.status === 'overdue') query = query.in('status', ['sent', 'overdue'])
    if (action.status === 'overdue') query = query.lt('due_date', new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague' }).format(new Date()))
  }
  const start = periodStart(action.period)
  if (start && ['invoices', 'expenses'].includes(action.area)) {
    const date = action.area === 'invoices' ? 'issue_date' : 'date'
    query = query.gte(date, start)
    if (action.period === 'last_month') query = query.lt(date, periodStart('this_month')!)
  }
  query = query.order(spec.order, { ascending: action.area === 'clients' || action.area === 'templates' })
  if (action.area === 'clients') query = query.order('id', { ascending: true })
  const { data, error, count } = await (clientListing && offset > 0 ? query.range(offset, offset + CLIENT_PAGE_SIZE - 1) : query.limit(CLIENT_PAGE_SIZE))
  if (error) throw new TaskError('DATABASE_UNAVAILABLE', 503)
  if (clientListing) {
    const records = data ?? []
    const truncated = typeof count === 'number' ? offset + records.length < count : records.length === CLIENT_PAGE_SIZE
    const nextOffset = offset + CLIENT_PAGE_SIZE
    return { area: action.area, records, count, offset, next_offset: truncated && nextOffset <= MAX_CLIENT_OFFSET ? nextOffset : null, truncated, limit: CLIENT_PAGE_SIZE }
  }
  return { area: action.area, records: data ?? [], count, truncated: typeof count === 'number' && count > (data?.length ?? 0), limit: 25 }
}
