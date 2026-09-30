import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { getUserPlan, isPaid } from '@/lib/plan'
import type { Expense } from '@/types'
import { apiT } from '@/lib/apiLocale'

export async function GET(req: Request) {
  const t = await apiT(req)
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!isPaid(await getUserPlan(userId))) {
    return NextResponse.json({ error: t('expensesPaid'), code: 'START_REQUIRED' }, { status: 403 })
  }

  const db = createServiceClient()
  const { data, error } = await db
    .from('expenses')
    .select('*')
    .eq('user_id', userId)
    .order('date', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data ?? [])
}

export async function POST(req: Request) {
  const t = await apiT(req)
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!isPaid(await getUserPlan(userId))) {
    return NextResponse.json({ error: t('expensesPaid'), code: 'START_REQUIRED' }, { status: 403 })
  }

  const body = await req.json() as Omit<Expense, 'id' | 'user_id' | 'created_at'>

  // Cesta k účtence musí být ve složce přihlášeného uživatele, jinak by šla podstrčit cizí soubor.
  if (body.receipt_url && !body.receipt_url.startsWith(`${userId}/`)) {
    return NextResponse.json({ error: t('invalidReceipt') }, { status: 400 })
  }

  const db = createServiceClient()

  const { data, error } = await db
    .from('expenses')
    .insert({ ...body, user_id: userId })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
