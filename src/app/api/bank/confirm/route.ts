import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { apiT } from '@/lib/apiLocale'
import { logInvoiceEvent } from '@/lib/invoiceLifecycle'

export async function POST(req: Request) {
  const t = await apiT(req)
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json().catch(() => null) as { invoiceIds?: unknown } | null
  const invoiceIds = body?.invoiceIds
  if (!Array.isArray(invoiceIds) || !invoiceIds.length) return NextResponse.json({ error: t('missingInvoiceIds') }, { status: 400 })
  if (invoiceIds.length > 1000 || invoiceIds.some(id => typeof id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))) {
    return NextResponse.json({ error: t('invalidData') }, { status: 400 })
  }

  const db = createServiceClient()
  // Zaplacená může být jen vystavená faktura — ne koncept ani stornovaný doklad
  const { data, error } = await db
    .from('invoices')
    .update({ status: 'paid', updated_at: new Date().toISOString() })
    .in('id', invoiceIds)
    .eq('user_id', userId)
    .eq('status', 'sent')
    .select('id')

  if (error) return NextResponse.json({ error: t('saveFailed') }, { status: 500 })
  for (const { id } of data ?? []) await logInvoiceEvent(db, id, userId, 'paid', { source: 'bank' })
  return NextResponse.json({ updated: data?.length ?? 0 })
}
