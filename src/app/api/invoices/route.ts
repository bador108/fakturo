import { auth, currentUser } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { getEffectivePlan } from '@/lib/stripe'
import { isPaid, freeClientLimitHit, FREE_CLIENT_LIMIT } from '@/lib/plan'
import { generateInvoiceNumber } from '@/lib/utils'
import { regionForNewUser } from '@/lib/ensureUser'
import { getUserRegion } from '@/lib/userCountry'
import { apiT } from '@/lib/apiLocale'
import { parseInvoiceBody } from '@/lib/invoiceValidation'
import { exchangeRateForIssue, logInvoiceEvent } from '@/lib/invoiceLifecycle'
import type { Invoice, InvoiceFormData } from '@/types'

async function ensureUser(userId: string, db: ReturnType<typeof createServiceClient>) {
  const { data: existing } = await db.from('users').select('id, plan, email').eq('id', userId).single()
  if (existing) return existing

  // Auto-create user if missing
  const clerkUser = await currentUser()
  const row = {
    id: userId,
    email: clerkUser?.emailAddresses[0]?.emailAddress ?? '',
    full_name: [clerkUser?.firstName, clerkUser?.lastName].filter(Boolean).join(' ') || null,
  }
  let { data: created, error: createErr } = await db.from('users').insert({ ...row, ...regionForNewUser() }).select().single()
  // Databáze bez sloupců country/locale (před migrací 13)
  if (createErr && /country|locale/.test(createErr.message)) ({ data: created, error: createErr } = await db.from('users').insert(row).select().single())

  if (createErr) console.error('User create error:', createErr.message, createErr.code)
  return created
}

export async function GET() {
  try {
    const { userId } = await auth()
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const db = createServiceClient()
    const { data, error } = await db
      .from('invoices')
      .select('*, invoice_items(*)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('[GET /api/invoices] Supabase error:', error.message, error.code, error.details)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }
    return NextResponse.json(data ?? [])
  } catch (e) {
    console.error('[GET /api/invoices] Unexpected error:', e)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const t = await apiT(req)
  const db = createServiceClient()
  const user = await ensureUser(userId, db)

  if (!user) return NextResponse.json({ error: t('userCreateFailed') }, { status: 500 })

  // Vystavená faktura musí mít dodavatele, odběratele a položku s cenou — jinak by spotřebovala číslo
  const parsed = parseInvoiceBody(await req.json().catch(() => null))
  if ('error' in parsed) return NextResponse.json({ error: t(parsed.error), code: 'INVALID', fields: parsed.fields }, { status: 400 })
  const body = parsed.data as unknown as InvoiceFormData & {
    subtotal: number; vat_amount: number; total: number; status: string
  }

  const effectivePlan = getEffectivePlan(user.plan, user.email)

  if (body.invoice_type === 'nabidka' && !isPaid(effectivePlan)) {
    return NextResponse.json({ error: t('quotesPaid'), code: 'START_REQUIRED' }, { status: 403 })
  }

  // Free: faktur neomezeně, odběratelů nejvýš FREE_CLIENT_LIMIT
  if (!isPaid(effectivePlan) && await freeClientLimitHit(userId, body)) {
    return NextResponse.json({ error: t('clientLimit', { limit: FREE_CLIENT_LIMIT }), code: 'START_REQUIRED' }, { status: 403 })
  }

  // Cizí měna = jiná než domácí měna země uživatele (CZK v Česku, USD v USA…)
  const { country } = await getUserRegion(userId)
  if (body.currency && body.currency !== country.currency && !isPaid(effectivePlan)) {
    return NextResponse.json({ error: t('foreignCurrencyPaid'), code: 'START_REQUIRED' }, { status: 403 })
  }

  const { items, ...invoiceData } = body
  // Jazyk dokladu jen když je vybraný (sloupec přidává migrace 13)
  if (!invoiceData.language) delete invoiceData.language
  // Opravný doklad a DDPP vznikají jen z původního dokladu (/api/invoices/[id]/correction, /ddpp)
  if (invoiceData.invoice_type === 'opravny' || invoiceData.invoice_type === 'ddpp') {
    return NextResponse.json({ error: t('invalidData'), code: 'INVALID' }, { status: 400 })
  }
  // Při vystavení kurz ČNB k DUZP pro přepočet DPH na Kč (faktura v cizí měně s českou DPH)
  const exchange_rate = body.status === 'sent' ? await exchangeRateForIssue(invoiceData as unknown as Invoice) : null

  // invoice_number přišel z čísla spočítaného při načtení stránky — pokud mezitím
  // vznikla jiná faktura se stejným číslem (dvojklik, dvě otevřené záložky, souběh
  // s cron generováním opakovaných faktur), insert spadne na unique constraintu.
  // Radši to vyřešit automaticky přeplánováním čísla, než uživatele poslat zpátky
  // k ručnímu opakování celého uložení.
  let invoice: Record<string, unknown> | null = null
  let invErr
  let attemptNumber = invoiceData.invoice_number
  for (let attempt = 0; attempt < 3; attempt++) {
    const result = await db
      .from('invoices')
      .insert({ ...invoiceData, exchange_rate, invoice_number: attemptNumber, user_id: userId })
      .select()
      .single()
    invoice = result.data
    invErr = result.error
    if (!invErr) break
    if (invErr.code !== '23505') break

    const { data: lastInvoice } = await db
      .from('invoices')
      .select('invoice_number')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
    attemptNumber = generateInvoiceNumber(lastInvoice?.invoice_number)
  }

  if (invErr) {
    const isDuplicate = invErr.code === '23505'
    return NextResponse.json(
      { error: isDuplicate ? t('duplicateNumber') : invErr.message, code: isDuplicate ? 'DUPLICATE_NUMBER' : undefined },
      { status: isDuplicate ? 409 : 500 }
    )
  }

  if (!invoice) return NextResponse.json({ error: t('saveFailed') }, { status: 500 })

  if (items?.length) {
    const rows = items.map((item, i) => ({
      invoice_id: invoice.id,
      position: i,
      description: item.description,
      quantity: item.quantity,
      unit: item.unit,
      unit_price: item.unit_price,
      vat_rate: item.vat_rate ?? country.vatRates[0],
    }))
    const { error: itemsErr } = await db.from('invoice_items').insert(rows)
    if (itemsErr) return NextResponse.json({ error: itemsErr.message }, { status: 500 })
  }

  await logInvoiceEvent(db, invoice.id as string, userId, body.status === 'sent' ? 'issued' : 'created')
  // Only response metadata is exposed; the account scope always comes from auth().
  // A failed analytics lookup must never turn a successfully saved invoice into an error.
  let isFirstInvoice = false
  try {
    const { data: first, error } = await db.from('invoices').select('id')
      .eq('user_id', userId).order('created_at', { ascending: true }).order('id', { ascending: true })
      .limit(1).maybeSingle()
    isFirstInvoice = !error && first?.id === invoice.id
  } catch { /* Saving succeeded; analytics is best effort. */ }
  return NextResponse.json({ ...invoice, isFirstInvoice }, { status: 201 })
}
