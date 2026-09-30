import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { ensureUser } from '@/lib/ensureUser'
import { isCountryCode, isLocale } from '@/lib/countries'

// Uloží zemi (daně, faktury) a jazyk (rozhraní, e-maily klientům) přihlášeného uživatele.
export async function PUT(req: Request) {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  await ensureUser(userId)

  const body = await req.json().catch(() => null) as { country?: unknown; locale?: unknown } | null
  const update: Record<string, string> = {}
  if (isCountryCode(body?.country)) update.country = body.country
  if (isLocale(body?.locale)) update.locale = body.locale
  if (!Object.keys(update).length) return NextResponse.json({ error: 'Invalid country or locale' }, { status: 400 })

  const db = createServiceClient()
  const { error } = await db.from('users').update(update).eq('id', userId)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true, ...update })
}
