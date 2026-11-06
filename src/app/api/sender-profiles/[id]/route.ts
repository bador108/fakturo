import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { parseSenderProfileInput } from '@/lib/accountInput'
import { apiT } from '@/lib/apiLocale'
import { getEffectivePlan } from '@/lib/stripe'
import { isPaid } from '@/lib/plan'

export async function DELETE(_req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const db = createServiceClient()
  const { error } = await db
    .from('sender_profiles')
    .delete()
    .eq('id', params.id)
    .eq('user_id', userId)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}

export async function PUT(req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const parsed = parseSenderProfileInput(await req.json().catch(() => null))
  if ('error' in parsed) {
    const t = await apiT(req)
    return NextResponse.json({ error: t('invalidData') }, { status: 400 })
  }
  const db = createServiceClient()
  const t = await apiT(req)

  // Logo is Start+Pro. Free may clear a logo or keep the same URL already stored
  // (historical profiles / downgrade); setting a new URL is blocked.
  if (parsed.data.logo_url) {
    const [{ data: user }, { data: existing }] = await Promise.all([
      db.from('users').select('plan, email').eq('id', userId).single(),
      db.from('sender_profiles').select('logo_url').eq('id', params.id).eq('user_id', userId).single(),
    ])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const sameLogo = existing.logo_url === parsed.data.logo_url
    if (!sameLogo && !isPaid(getEffectivePlan(user?.plan ?? 'free', user?.email))) {
      return NextResponse.json({ error: t('logoPro'), code: 'START_REQUIRED' }, { status: 403 })
    }
  }

  const { data, error } = await db
    .from('sender_profiles')
    .update(parsed.data)
    .eq('id', params.id)
    .eq('user_id', userId)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
