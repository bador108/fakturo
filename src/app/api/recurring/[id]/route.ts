import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { parseRecurringInput } from '@/lib/accountInput'
import { apiT } from '@/lib/apiLocale'

export async function PATCH(req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const parsed = parseRecurringInput(await req.json().catch(() => null))
  if ('error' in parsed) {
    const t = await apiT(req)
    return NextResponse.json({ error: t('invalidData') }, { status: 400 })
  }
  const db = createServiceClient()

  const { data, error } = await db
    .from('recurring_invoices')
    .update({ ...parsed.data, ...(['next_date', 'recurrence'].some(key => Object.hasOwn(parsed.data, key)) ? { recurrence_anchor_date: null } : {}) })
    .eq('id', params.id)
    .eq('user_id', userId)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function DELETE(_req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const db = createServiceClient()
  const { error } = await db
    .from('recurring_invoices')
    .delete()
    .eq('id', params.id)
    .eq('user_id', userId)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}
