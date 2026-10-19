import { TASK_OPERATIONS, validRecordId, type AppTask, type TaskOperation } from './tasks'
import { parseInvoiceDraft } from './draft'
import { COUNTRY_CODES } from '../countries'

const clientFields = ['name', 'address', 'city', 'zip', 'country', 'ico', 'dic', 'email', 'phone', 'notes']
const expenseFields = ['vendor', 'description', 'amount', 'currency', 'category', 'date', 'vat_claimable']
const invoiceFields = ['client_name', 'client_address', 'client_city', 'client_zip', 'client_ico', 'client_dic', 'client_email', 'client_country', 'currency', 'vat_payer', 'items', 'notes', 'due_date', 'issue_date']
const fields: Record<TaskOperation, string[]> = {
  create_client: clientFields, update_client: clientFields, delete_client: [],
  create_expense: expenseFields, update_expense: expenseFields, delete_expense: [],
  mark_invoice_paid: [], mark_invoice_unpaid: [], copy_invoice: [], delete_invoice: [], send_invoice: ['email'],
  pause_recurring: [], resume_recurring: [], delete_recurring: [],
  create_template: ['name', 'description', 'unit', 'unit_price'], delete_template: [], set_reminders: ['reminder_days', 'reminder_tone'],
  create_invoice_draft: [...invoiceFields, 'client_id'], update_invoice: invoiceFields,
}
const creates: TaskOperation[] = ['create_client', 'create_expense', 'create_template', 'set_reminders', 'create_invoice_draft']
export function parseAppTask(value: unknown): AppTask | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const raw = value as Record<string, unknown>
  if (!TASK_OPERATIONS.includes(raw.operation as TaskOperation)) return null
  const operation = raw.operation as TaskOperation
  if (!creates.includes(operation) && !validRecordId(raw.id)) return null
  if (raw.payload != null && (typeof raw.payload !== 'object' || Array.isArray(raw.payload))) return null
  const input = (raw.payload ?? {}) as Record<string, unknown>
  // Reject identity, billing, storage paths, arbitrary endpoints and every other unsupported field.
  if (Object.keys(input).some(key => !fields[operation].includes(key))) return null
  const payload: AppTask['payload'] = {}
  for (const [key, value] of Object.entries(input)) {
    if (key === 'client_id') {
      if (!validRecordId(value)) return null
      payload[key] = value
    } else if (['amount', 'unit_price'].includes(key)) {
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1e10) return null
      payload[key] = value
    } else if (key === 'vat_claimable' || key === 'vat_payer') {
      if (typeof value !== 'boolean') return null
      payload[key] = value
    } else if (key === 'items') {
      const draft = parseInvoiceDraft({ client_name: 'Validation', currency: 'CZK', items: value })
      if (!draft || (input.vat_payer !== false && draft.items.some(item => item.vat_rate === null))) return null
      payload.items = draft.items.map(item => ({ ...item, vat_rate: input.vat_payer === false ? 0 : item.vat_rate }))
    } else if (key === 'reminder_days') {
      if (!Array.isArray(value) || value.length > 9 || !value.every(day => typeof day === 'number' && [1, 3, 7, 14, -1, -3, -7, -14, -30].includes(day))) return null
      payload[key] = Array.from(new Set(value))
    } else {
      if (typeof value !== 'string' || value.length > (key === 'notes' ? 1000 : 300) || /[\u0000-\u001f]/.test(value)) return null
      payload[key] = value.trim()
    }
  }
  if ('email' in payload && (typeof payload.email !== 'string' || (payload.email !== '' && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(payload.email)) || payload.email.length > 254)) return null
  if ('client_email' in payload && (typeof payload.client_email !== 'string' || (payload.client_email !== '' && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(payload.client_email)))) return null
  for (const key of ['name','vendor']) if (key in payload && !payload[key]) return null
  for (const key of ['country', 'client_country']) if (key in payload && !COUNTRY_CODES.includes(payload[key] as typeof COUNTRY_CODES[number])) return null
  if ('currency' in payload && !(operation.includes('invoice') ? ['CZK', 'EUR', 'USD', 'GBP', 'PLN'] : ['CZK', 'EUR', 'USD']).includes(String(payload.currency))) return null
  if ('category' in payload && !['kancelar', 'cestovne', 'software', 'hardware', 'marketing', 'ostatni'].includes(String(payload.category))) return null
  if ('reminder_tone' in payload && !['pratelsky', 'vecny', 'formalni'].includes(String(payload.reminder_tone))) return null
  for (const key of ['date', 'due_date', 'issue_date']) if (key in payload) {
    const value = payload[key]
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
    const date = new Date(`${value}T00:00:00Z`)
    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) return null
  }
  if (['create_client', 'create_template'].includes(operation) && !payload.name) return null
  if (operation === 'create_template' && (typeof payload.unit_price !== 'number' || !payload.description || !payload.unit)) return null
  if (operation === 'create_expense' && (!payload.vendor || typeof payload.amount !== 'number' || !payload.currency || !payload.date)) return null
  if (operation === 'send_invoice' && !payload.email) return null
  if (operation === 'set_reminders' && !Array.isArray(payload.reminder_days)) return null
  if (operation === 'create_invoice_draft' && (!payload.client_name || !payload.currency || typeof payload.vat_payer !== 'boolean' || !Array.isArray(payload.items))) return null
  if (operation === 'update_invoice' && 'vat_payer' in payload && !Array.isArray(payload.items)) return null
  if (operation.startsWith('update_') && !Object.keys(payload).length) return null
  return { operation, ...(creates.includes(operation) ? {} : { id: raw.id as string }), payload }
}
