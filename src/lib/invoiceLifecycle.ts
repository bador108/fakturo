import { createServiceClient } from '@/lib/supabase'
import { logRuntimeError } from '@/lib/runtime-log'
import { saveInvoiceAtomic } from '@/lib/invoicePersistence'
import { calcTotals, generateInvoiceNumber } from '@/lib/utils'
import type { Invoice, InvoiceItem } from '@/types'

type Db = ReturnType<typeof createServiceClient>
type FullInvoice = Invoice & { invoice_items?: InvoiceItem[] }

// Vystavený daňový doklad se nesmí měnit ani mazat (souvislá řada, archivace) — opravuje se opravným
// dokladem, ruší stornem. Cenová nabídka daňový doklad není, ta zůstává upravitelná.
export function isLocked(inv: { status: string; invoice_type: string }): boolean {
  return inv.status !== 'draft' && inv.invoice_type !== 'nabidka'
}

/** Záznam do historie dokladu. Chyba zápisu nesmí shodit samotnou akci. */
export async function logInvoiceEvent(db: Db, invoiceId: string, userId: string, action: string, detail?: Record<string, unknown>) {
  const { error } = await db.from('invoice_events').insert({ invoice_id: invoiceId, user_id: userId, action, detail: detail ?? null })
  if (error) logRuntimeError({ source: 'handled', area: 'database', code: 'INVOICE_EVENT_FAILED' })
}

async function nextInvoiceNumber(db: Db, userId: string): Promise<string> {
  const { data } = await db.from('invoices').select('invoice_number').eq('user_id', userId).is('import_source', null)
    .order('created_at', { ascending: false }).limit(1).maybeSingle()
  return generateInvoiceNumber(data?.invoice_number)
}

// Sloupce, které nový odvozený doklad nikdy nepřebírá z původního
const NOT_COPIED = ['id', 'invoice_items', 'created_at', 'updated_at', 'status', 'public_token', 'invoice_number', 'variable_symbol',
  'related_invoice_id', 'related_invoice_number', 'correction_reason', 'exchange_rate'] as const

/**
 * Nový doklad odvozený z existujícího (kopie, opravný doklad, DDPP) s dalším číslem v řadě.
 * Číslo může kolidovat se souběžně vytvořenou fakturou — pak se vezme další (stejně jako POST /api/invoices).
 */
export async function insertDerivedInvoice(
  db: Db, userId: string, original: FullInvoice,
  overrides: Partial<Invoice> & { status: Invoice['status'] },
  items: Pick<InvoiceItem, 'description' | 'quantity' | 'unit' | 'unit_price' | 'vat_rate'>[],
  correction?: { originalId: string; cancelOriginal: boolean },
): Promise<{ id: string; invoice_number: string } | { error: string; code?: string }> {
  const base: Record<string, unknown> = { ...original }
  for (const key of NOT_COPIED) delete base[key]
  // Součty vždy z položek nového dokladu (u storna záporné), ne z původní faktury
  const vatPayer = overrides.vat_payer ?? original.vat_payer
  const reverseCharge = overrides.reverse_charge ?? original.reverse_charge
  const { subtotal, vat_amount, total } = calcTotals(items.map(i => ({ ...i, vat_rate: i.vat_rate ?? 21 })), vatPayer, reverseCharge)
  Object.assign(base, { subtotal, vat_amount, total })

  let created: { id: string; invoice_number: string } | null = null
  for (let attempt = 0; attempt < 3 && !created; attempt++) {
    const number = await nextInvoiceNumber(db, userId)
    const header = { ...base, ...overrides, invoice_number: number, variable_symbol: number.replace(/\D/g, '') }
    const { data, error } = correction
      ? await db.rpc('create_invoice_correction_atomic', {
        p_user_id: userId, p_original_id: correction.originalId, p_cancel_original: correction.cancelOriginal,
        p_header: header,
        p_items: items.map((item, position) => ({ position, description: item.description, quantity: item.quantity, unit: item.unit || 'ks', unit_price: item.unit_price, vat_rate: item.vat_rate ?? 21 })),
      })
      : await saveInvoiceAtomic(db, userId, header, items)
    if (data) created = data
    else if (error?.code !== '23505') return { error: error?.message ?? 'insert failed', code: error?.code }
  }
  if (!created) return { error: 'duplicate invoice number' }

  return created
}

// Kurz ČNB platný pro daný den (Kč za 1 jednotku měny). ČNB vrací poslední vyhlášený kurz k tomu dni.
export async function cnbRateOn(currency: string, isoDate: string): Promise<number | null> {
  if (currency === 'CZK') return 1
  const [y, m, d] = isoDate.slice(0, 10).split('-')
  const url = `https://www.cnb.cz/cs/financni-trhy/devizovy-trh/kurzy-devizoveho-trhu/kurzy-devizoveho-trhu/denni_kurz.txt?date=${d}.${m}.${y}`
  try {
    const res = await fetch(url, { cache: 'no-store' })
    if (!res.ok) return null
    for (const line of (await res.text()).split('\n').slice(2)) {
      const [, , amount, code, rate] = line.split('|')
      if (code === currency) return Number(rate.replace(',', '.')) / Number(amount)
    }
  } catch {
    logRuntimeError({ source: 'handled', area: 'documents', code: 'EXCHANGE_RATE_FAILED' })
  }
  return null
}

/** Kurz pro přepočet DPH na Kč — jen český plátce DPH, faktura v cizí měně s českou DPH. */
export async function exchangeRateForIssue(inv: Pick<Invoice, 'currency' | 'vat_payer' | 'reverse_charge' | 'sender_country' | 'duzp' | 'issue_date'>): Promise<number | null> {
  if (inv.currency === 'CZK' || !inv.vat_payer || inv.reverse_charge || inv.sender_country !== 'CZ') return null
  return cnbRateOn(inv.currency, inv.duzp || inv.issue_date)
}
