import { randomBytes } from 'node:crypto'
import { auth } from '@clerk/nextjs/server'
import { createServiceClient } from '@/lib/supabase'
import { getEffectivePlan } from '@/lib/stripe'
import { isPaid } from '@/lib/plan'

// Odkaz pro účetní: tajný token v URL, jen čtení a exporty. Funguje jen dokud má vlastník placený plán.
const TOKEN_RE = /^[A-Za-z0-9_-]{32}$/

export function newAccountantToken(): string {
  return randomBytes(24).toString('base64url')
}

/** Vlastník odkazu pro účetní, nebo null (neplatný / zrušený token, vlastník bez placeného plánu). */
export async function accountantOwner(token: string): Promise<{ id: string; full_name: string | null } | null> {
  if (!TOKEN_RE.test(token)) return null
  const db = createServiceClient()
  const { data } = await db.from('users').select('id, plan, email, full_name').eq('accountant_token', token).maybeSingle()
  if (!data || !isPaid(getEffectivePlan(data.plan, data.email))) return null
  return { id: data.id, full_name: data.full_name }
}

/** Čí data exportovat: přihlášený uživatel, nebo vlastník odkazu pro účetní (?ucetni=token). */
export async function exportUserId(req: Request): Promise<string | null> {
  const token = new URL(req.url).searchParams.get('ucetni')
  if (token) return (await accountantOwner(token))?.id ?? null
  const { userId } = await auth()
  return userId
}
