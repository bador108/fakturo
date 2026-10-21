import { auth } from '@clerk/nextjs/server'
import { logRuntimeError } from '@/lib/runtime-log'
import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { setAutoRenew } from '@/lib/subscription'
import { apiT } from '@/lib/apiLocale'

// Zapnutí / vypnutí automatického obnovení předplatného — mění přímo předplatné ve Stripe,
// plán v databázi pak srovná webhook (customer.subscription.updated / deleted).
export async function POST(req: Request) {
  const t = await apiT(req)
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { autoRenew } = await req.json().catch(() => ({}))
  if (typeof autoRenew !== 'boolean') {
    return NextResponse.json({ error: 'Invalid autoRenew' }, { status: 400 })
  }

  const db = createServiceClient()
  const { data: user } = await db.from('users').select('stripe_subscription_id').eq('id', userId).single()
  if (!user?.stripe_subscription_id) {
    return NextResponse.json({ error: t('noSubscription') }, { status: 404 })
  }

  try {
    const summary = await setAutoRenew(user.stripe_subscription_id, autoRenew)
    return NextResponse.json(summary)
  } catch {
    logRuntimeError({ source: 'handled', area: 'payments', code: 'BILLING_REQUEST_FAILED', method: 'POST' })
    return NextResponse.json({ error: t('subscriptionChangeFailed') }, { status: 500 })
  }
}
