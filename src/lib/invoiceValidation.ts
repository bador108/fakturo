import { calcTotals } from '@/lib/utils'
import { isInvoiceLogoUrl } from '@/lib/logoSources'
import type { InvoiceItemDraft, InvoiceStatus } from '@/types'

export const MAX_INVOICE_ITEMS = 100
const STATUSES: InvoiceStatus[] = ['draft', 'sent', 'paid', 'overdue', 'cancelled']
// Sloupce, které určuje server — z těla požadavku se nikdy nepřepíšou
const SERVER_OWNED = ['id', 'user_id', 'public_token', 'created_at', 'updated_at', 'invoice_items', 'related_invoice_id', 'related_invoice_number', 'exchange_rate']

/** Co chybí, aby šla faktura vystavit. Koncept se ukládá i neúplný. */
export type InvoiceIssue = 'sender_name' | 'client_name' | 'items' | 'correction_reason'

const filled = (v: unknown) => typeof v === 'string' && v.trim() !== ''

export function invoiceIssues(form: { sender_name?: unknown; client_name?: unknown; items?: unknown; invoice_type?: unknown; correction_reason?: unknown }): InvoiceIssue[] {
  const issues: InvoiceIssue[] = []
  if (!filled(form.sender_name)) issues.push('sender_name')
  if (!filled(form.client_name)) issues.push('client_name')
  const items = Array.isArray(form.items) ? (form.items as Partial<InvoiceItemDraft>[]) : []
  if (!items.some(i => filled(i?.description) && Number(i?.unit_price) > 0)) issues.push('items')
  // Opravný daňový doklad musí uvádět důvod opravy (§ 45 ZDPH)
  if (form.invoice_type === 'opravny' && !filled(form.correction_reason)) issues.push('correction_reason')
  return issues
}

function isItem(i: unknown): boolean {
  if (!i || typeof i !== 'object') return false
  const { description, quantity, unit_price } = i as Record<string, unknown>
  return typeof description === 'string' && Number.isFinite(Number(quantity)) && Number.isFinite(Number(unit_price))
}

type ParseResult =
  | { error: 'invalidData' | 'tooManyItems' | 'invoiceIncomplete'; fields?: InvoiceIssue[] }
  | { data: Record<string, unknown> & { status: InvoiceStatus; items?: InvoiceItemDraft[] } }

/** Tělo POST/PUT /api/invoices: typy, úplnost vystavené faktury a součty spočítané na serveru. */
export function parseInvoiceBody(body: unknown): ParseResult {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { error: 'invalidData' }
  const b = body as Record<string, unknown>
  if (!STATUSES.includes(b.status as InvoiceStatus)) return { error: 'invalidData' }
  if (['sender_name', 'client_name', 'invoice_number', 'correction_reason'].some(k => b[k] != null && typeof b[k] !== 'string')) return { error: 'invalidData' }
  if (b.sender_logo_url != null && b.sender_logo_url !== '' && !isInvoiceLogoUrl(b.sender_logo_url)) return { error: 'invalidData' }
  if (b.items !== undefined && (!Array.isArray(b.items) || !b.items.every(isItem))) return { error: 'invalidData' }
  if (Array.isArray(b.items) && b.items.length > MAX_INVOICE_ITEMS) return { error: 'tooManyItems' }

  if (b.status !== 'draft') {
    const fields = invoiceIssues(b)
    if (fields.length) return { error: 'invoiceIncomplete', fields }
  }

  const data = { ...b } as Record<string, unknown> & { status: InvoiceStatus; items?: InvoiceItemDraft[] }
  for (const k of SERVER_OWNED) delete data[k]
  // Součty nepřebíráme od klienta, počítají se z položek (stejně jako PDF)
  if (Array.isArray(data.items)) {
    const { subtotal, vat_amount, total } = calcTotals(data.items, Boolean(data.vat_payer), Boolean(data.reverse_charge))
    Object.assign(data, { subtotal, vat_amount, total })
  }
  return { data }
}
