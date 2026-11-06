import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { getEffectivePlan } from '@/lib/stripe'
import { isPro, isPaid } from '@/lib/plan'
import { apiT } from '@/lib/apiLocale'
import { parseSenderProfileInput } from '@/lib/accountInput'

export async function GET() {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const db = createServiceClient()
  const { data, error } = await db
    .from('sender_profiles')
    .select('*')
    .eq('user_id', userId)
    .order('is_default', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data ?? [])
}

export async function POST(req: Request) {
  const t = await apiT(req)
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const parsed = parseSenderProfileInput(await req.json().catch(() => null), true)
  if ('error' in parsed) return NextResponse.json({ error: t('invalidData') }, { status: 400 })
  const db = createServiceClient()

  const [{ data: user }, { count }] = await Promise.all([
    db.from('users').select('plan, email').eq('id', userId).single(),
    db.from('sender_profiles').select('*', { count: 'exact', head: true }).eq('user_id', userId),
  ])
  const effectivePlan = getEffectivePlan(user?.plan ?? 'free', user?.email)
  if (!isPro(effectivePlan) && (count ?? 0) >= 1) {
    return NextResponse.json({ error: t('profilesPro'), code: 'PRO_REQUIRED' }, { status: 403 })
  }
  // Logo is Start+Pro; Free must not persist a (forged) logo URL on create.
  if (parsed.data.logo_url && !isPaid(effectivePlan)) {
    return NextResponse.json({ error: t('logoPro'), code: 'START_REQUIRED' }, { status: 403 })
  }

  const { data, error } = await db
    .from('sender_profiles')
    .insert({ ...parsed.data, user_id: userId })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
