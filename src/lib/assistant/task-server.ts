import { createHash } from 'node:crypto'
import { signTask, type SignedTask } from './task-token'
import { parseAppTask } from './task-validation'
import { taskTitle, taskPayloadLines, type AppTask, type TaskConfirmation, type AppPage } from './tasks'
import type { AssistantLocale, AssistantMessage } from './types'
import { invoiceSender, resolveInvoiceCustomer } from './invoice-context'
import { parseInvoiceDraft } from './draft'

const getDatabase = async () => (await import('@/lib/supabase')).createServiceClient()
const getPlan = async (userId: string) => (await import('@/lib/plan')).getUserPlan(userId)
export type TaskServerDependencies = { getDb?: typeof getDatabase; getPlan?: typeof getPlan; secret?: string }
export class TaskError extends Error {
  constructor(public code: 'INVALID_TASK' | 'TARGET_CHANGED' | 'TASK_USED' | 'PLAN_REQUIRED' | 'DATABASE_UNAVAILABLE', public status = 400) { super(code) }
}
export function taskTarget(task: AppTask): { table: string; fields: string; page: AppPage } {
  if (task.operation === 'create_invoice_draft') return { table: 'sender_profiles', fields: 'id,name,address,city,zip,country,ico,dic,bank_account,iban,email,phone', page: 'invoices' }
  if (task.operation.includes('client')) return { table: 'clients', fields: 'id,name,email,ico,address,city,zip,country,dic,phone,notes', page: 'clients' }
  if (task.operation.includes('expense')) return { table: 'expenses', fields: 'id,vendor,description,amount,currency,date,category,vat_claimable', page: 'expenses' }
  if (task.operation.includes('recurring')) return { table: 'recurring_invoices', fields: 'id,name,client_name,is_active,next_date,recurrence', page: 'recurring' }
  if (task.operation.includes('template')) return { table: 'item_templates', fields: 'id,name,description,unit,unit_price', page: 'templates' }
  if (task.operation === 'set_reminders') return { table: 'users', fields: 'id,reminder_days,reminder_tone', page: 'reminders' }
  return { table: 'invoices', fields: 'id,invoice_number,client_name,client_email,status,total,currency,invoice_type,issue_date,due_date,notes,vat_payer,invoice_items(description,quantity,unit,unit_price,vat_rate,position)', page: 'invoices' }
}
function canonical(value: unknown): unknown {
  if (Array.isArray(value)) {
    const items = value.every(item => item && typeof item === 'object' && 'position' in item) ? [...value].sort((a, b) => Number(a.position) - Number(b.position)) : value
    return items.map(canonical)
  }
  return value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([key, entry]) => [key, canonical(entry)])) : value
}
export const taskFingerprint = (target: unknown) => target ? createHash('sha256').update(JSON.stringify(canonical(target))).digest('hex') : null

export async function authorizeTask(task: AppTask, userId: string, deps: TaskServerDependencies = {}): Promise<Record<string, unknown> | null> {
  const { table, fields } = taskTarget(task)
  if (['expenses', 'item_templates', 'recurring_invoices'].includes(table) || task.operation === 'set_reminders') {
    const plan = await (deps.getPlan ?? getPlan)(userId)
    if (table === 'expenses' ? !['start', 'pro'].includes(plan) : plan !== 'pro') throw new TaskError('PLAN_REQUIRED', 403)
  }
  if (!task.id && !['set_reminders', 'create_invoice_draft'].includes(task.operation)) return null
  const db = await (deps.getDb ?? getDatabase)()
  if (task.operation === 'create_invoice_draft') {
    const profile = await invoiceSender(userId, deps.getDb ?? getDatabase)
    const parsed = parseInvoiceDraft(task.payload)
    if (!parsed) throw new TaskError('INVALID_TASK')
    const { customer } = await resolveInvoiceCustomer(parsed, userId, deps.getDb ?? getDatabase)
    return { ...profile, client_snapshot: customer }
  }
  const query = db.from(table).select(fields).eq('id', task.operation === 'set_reminders' ? userId : task.id!)
  const { data, error } = await (table === 'users' ? query : query.eq('user_id', userId)).maybeSingle()
  if (error) throw new TaskError('DATABASE_UNAVAILABLE', 503)
  if (!data) throw new TaskError('INVALID_TASK', 404)
  const row = data as unknown as Record<string, unknown>
  if (task.operation === 'delete_invoice' && row.status !== 'draft' && row.invoice_type !== 'nabidka') throw new TaskError('INVALID_TASK', 409)
  if (['mark_invoice_paid', 'mark_invoice_unpaid'].includes(task.operation) && !['sent', 'paid'].includes(String(row.status))) throw new TaskError('INVALID_TASK', 409)
  if (task.operation === 'send_invoice' && ['draft', 'cancelled'].includes(String(row.status))) throw new TaskError('INVALID_TASK', 409)
  if (task.operation === 'update_invoice' && row.status !== 'draft') throw new TaskError('INVALID_TASK', 409)
  return row
}

export async function prepareTask(value: unknown, userId: string | null, locale: AssistantLocale, messages: AssistantMessage[], deps: TaskServerDependencies = {}): Promise<TaskConfirmation | null> {
  if (!userId) return null
  const task = parseAppTask(value)
  if (!task) throw new TaskError('INVALID_TASK')
  if (task.operation === 'create_invoice_draft') {
    const draft = parseInvoiceDraft(task.payload)
    if (!draft) throw new TaskError('INVALID_TASK')
    const resolved = await resolveInvoiceCustomer(draft, userId, deps.getDb ?? getDatabase)
    for (const key of ['client_id', 'client_name', 'client_ico', 'client_dic', 'client_address', 'client_city', 'client_zip', 'client_country', 'client_email']) delete task.payload[key]
    const enriched = parseAppTask({ ...task, payload: { ...task.payload, ...resolved.draft } })
    if (!enriched) throw new TaskError('INVALID_TASK')
    task.payload = enriched.payload
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague' }).format(new Date())
    task.payload.issue_date ??= today
    task.payload.due_date ??= new Date(new Date(`${today}T12:00:00Z`).getTime() + 14 * 86400000).toISOString().slice(0, 10)
  }
  const row = await authorizeTask(task, userId, deps)
  if (task.operation === 'send_invoice' && row?.client_email !== task.payload.email && !messages.some(message => message.role === 'user' && message.content.includes(String(task.payload.email)))) throw new TaskError('INVALID_TASK')
  const lines: string[] = []
  if (row) {
    lines.push([row.invoice_number, row.name ?? row.client_name ?? row.vendor, row.total ?? row.amount, row.currency].filter(value => value != null && value !== '').join(' · '))
    const context = [row.ico, row.email, row.address, row.next_date, row.recurrence].filter(value => value != null && value !== '').join(' · ')
    if (context) lines.push(context)
  }
  lines.push(...taskPayloadLines(locale, task.payload))
  return { token: signTask(task, userId, locale, taskFingerprint(row), deps.secret), title: taskTitle(locale, task.operation), lines }
}

export async function claimTask(task: SignedTask, deps: TaskServerDependencies = {}): Promise<void> {
  const current = await authorizeTask(task.task, task.userId, deps)
  if (taskFingerprint(current) !== task.expected) throw new TaskError('TARGET_CHANGED', 409)
  const db = await (deps.getDb ?? getDatabase)()
  const bucket = `action:${createHash('sha256').update(`${task.userId}:${task.nonce}`).digest('hex')}`
  // The existing private quota table supplies a shared unique constraint across Vercel instances.
  const { error } = await db.from('faktik_usage').insert({ bucket, window_start: new Date(task.expires).toISOString(), used: 1 })
  if (error?.code === '23505') throw new TaskError('TASK_USED', 409)
  if (error) throw new TaskError('DATABASE_UNAVAILABLE', 503)
}
