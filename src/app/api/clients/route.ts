import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { ensureUser } from '@/lib/ensureUser'
import { getUserPlan, isPaid, FREE_CLIENT_LIMIT } from '@/lib/plan'
import { apiT } from '@/lib/apiLocale'
import { parseClientInput } from '@/lib/accountInput'

export async function GET() {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  await ensureUser(userId)
  const db = createServiceClient()
  const { data, error } = await db
    .from('clients')
    .select('*')
    .eq('user_id', userId)
    .order('name')
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: Request) {
  const t = await apiT(req)
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  await ensureUser(userId)
  const db = createServiceClient()

  if (!isPaid(await getUserPlan(userId))) {
    const { count } = await db.from('clients').select('*', { count: 'exact', head: true }).eq('user_id', userId)
    if ((count ?? 0) >= FREE_CLIENT_LIMIT) {
      return NextResponse.json({ error: t('clientLimit', { limit: FREE_CLIENT_LIMIT }), code: 'START_REQUIRED' }, { status: 403 })
    }
  }

  const parsed = parseClientInput(await req.json().catch(() => null), true)
  if ('error' in parsed) return NextResponse.json({ error: t('invalidData') }, { status: 400 })
  const { data, error } = await db
    .from('clients')
    .insert({ ...parsed.data, user_id: userId })
    .select()
    .single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
