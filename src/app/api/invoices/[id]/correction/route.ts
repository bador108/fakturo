import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { insertDerivedInvoice, isLocked, logInvoiceEvent } from '@/lib/invoiceLifecycle'
import { apiT } from '@/lib/apiLocale'
import type { Invoice, InvoiceItem } from '@/types'

// Opravný daňový doklad k vystavené faktuře (§ 45 ZDPH):
//   kind 'storno' → doklad na celou částku se zápornými položkami, rovnou vystavený; oba doklady mají stav „stornováno“
//   kind 'oprava' → koncept se zápornými položkami původní faktury, uživatel upraví rozdíl a doplní důvod
export async function POST(req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const t = await apiT(req)
  const { kind } = (await req.json().catch(() => ({}))) as { kind?: string }
  if (kind !== 'storno' && kind !== 'oprava') return NextResponse.json({ error: t('invalidData') }, { status: 400 })

  const db = createServiceClient()
  const { data: original } = await db.from('invoices').select('*, invoice_items(*)')
    .eq('id', params.id).eq('user_id', userId).single()
  if (!original) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  // Opravovat jde jen vystavený daňový doklad (faktura nebo DDPP), ne koncept, nabídku ani zálohovou fakturu
  if (!isLocked(original) || !['faktura', 'ddpp'].includes(original.invoice_type)) {
    return NextResponse.json({ error: t('correctionNotAllowed'), code: 'NOT_ALLOWED' }, { status: 409 })
  }
  if (original.status === 'cancelled') return NextResponse.json({ error: t('alreadyCancelled'), code: 'CANCELLED' }, { status: 409 })

  const today = new Date().toISOString().slice(0, 10)
  const items = ((original.invoice_items ?? []) as InvoiceItem[])
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
    .map(i => ({ ...i, quantity: -Number(i.quantity) }))
  const storno = kind === 'storno'

  const doc = await insertDerivedInvoice(db, userId, original as Invoice, {
    invoice_type: 'opravny',
    // Stornovací pár (faktura + storno) má stav cancelled — do přehledů příjmů nevstupuje, do exportů pro účetní ano
    status: storno ? 'cancelled' : 'draft',
    issue_date: today,
    duzp: today,
    due_date: today,
    related_invoice_id: original.id,
    related_invoice_number: original.invoice_number,
    correction_reason: storno ? t('stornoReason', { number: original.invoice_number }) : '',
    // Opravný doklad se přepočítává kurzem původní faktury
    exchange_rate: original.exchange_rate ?? null,
  }, items, { originalId: original.id, cancelOriginal: storno })
  if ('error' in doc) {
    if (doc.code === '55000') return NextResponse.json({ error: t('correctionNotAllowed'), code: 'NOT_ALLOWED' }, { status: 409 })
    if (doc.code === 'P0002') return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ error: t('saveFailed') }, { status: 500 })
  }

  await logInvoiceEvent(db, doc.id, userId, storno ? 'issued' : 'created', { correctionOf: original.invoice_number, kind })
  if (storno) {
    await logInvoiceEvent(db, original.id, userId, 'cancelled', { by: doc.invoice_number })
  } else {
    await logInvoiceEvent(db, original.id, userId, 'correction', { by: doc.invoice_number })
  }
  return NextResponse.json({ id: doc.id }, { status: 201 })
}
