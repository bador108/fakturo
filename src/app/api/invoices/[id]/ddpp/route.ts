import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { insertDerivedInvoice, logInvoiceEvent } from '@/lib/invoiceLifecycle'
import { apiT } from '@/lib/apiLocale'
import type { Invoice, InvoiceItem } from '@/types'

// Daňový doklad k přijaté platbě: plátce DPH ho vystaví do 15 dnů od přijetí zálohy.
// Vznikne jako koncept s položkami zálohové faktury a DUZP = dnes (uživatel upraví na den platby).
export async function POST(req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const t = await apiT(req)

  const db = createServiceClient()
  const { data: advance } = await db.from('invoices').select('*, invoice_items(*)')
    .eq('id', params.id).eq('user_id', userId).single()
  if (!advance) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (advance.invoice_type !== 'zalohova' || !advance.vat_payer) {
    return NextResponse.json({ error: t('ddppNotAllowed'), code: 'NOT_ALLOWED' }, { status: 409 })
  }
  if (advance.status !== 'paid') return NextResponse.json({ error: t('ddppNeedsPaid'), code: 'NOT_PAID' }, { status: 409 })

  const today = new Date().toISOString().slice(0, 10)
  const items = ((advance.invoice_items ?? []) as InvoiceItem[]).sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
  const doc = await insertDerivedInvoice(db, userId, advance as Invoice, {
    invoice_type: 'ddpp',
    status: 'draft',
    issue_date: today,
    duzp: today,
    due_date: today,
    related_invoice_id: advance.id,
    related_invoice_number: advance.invoice_number,
  }, items)
  if ('error' in doc) return NextResponse.json({ error: doc.error }, { status: 500 })

  await logInvoiceEvent(db, doc.id, userId, 'created', { ddppFor: advance.invoice_number })
  await logInvoiceEvent(db, advance.id, userId, 'ddpp', { by: doc.invoice_number })
  return NextResponse.json({ id: doc.id }, { status: 201 })
}
