import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { getUserPlan, isPaid } from '@/lib/plan'
import { newAccountantToken } from '@/lib/accountant'
import { apiT } from '@/lib/apiLocale'

// Vytvoří nový odkaz pro účetní (starý tím přestane platit)
export async function POST(req: Request) {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const t = await apiT(req)
  if (!isPaid(await getUserPlan(userId))) {
    return NextResponse.json({ error: t('accountantLinkPaid'), code: 'START_REQUIRED' }, { status: 403 })
  }
  const token = newAccountantToken()
  const db = createServiceClient()
  const { error } = await db.from('users').update({ accountant_token: token }).eq('id', userId)
  if (error) return NextResponse.json({ error: t('saveFailed') }, { status: 500 })
  return NextResponse.json({ token })
}

// Zruší odkaz pro účetní
export async function DELETE() {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const db = createServiceClient()
  await db.from('users').update({ accountant_token: null }).eq('id', userId)
  return NextResponse.json({ success: true })
}
