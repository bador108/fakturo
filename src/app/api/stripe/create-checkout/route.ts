import { auth, currentUser } from '@clerk/nextjs/server'
import { logRuntimeError } from '@/lib/runtime-log'
import { NextResponse } from 'next/server'
import { getOrCreateStripeCustomer, createSubscriptionCheckout } from '@/lib/stripe'
import { ensureUser } from '@/lib/ensureUser'
import { isSameOriginRequest } from '@/lib/ai/origin'

export async function POST(req: Request) {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!isSameOriginRequest(req)) return NextResponse.json({ error: 'Invalid origin' }, { status: 403 })

  const body = await req.json().catch(() => ({}))
  const plan: 'start' | 'pro' = body.plan === 'start' ? 'start' : 'pro'
  const billing: 'monthly' | 'annual' = body.billing === 'annual' ? 'annual' : 'monthly'

  const user = await currentUser()
  const email = user?.emailAddresses[0]?.emailAddress ?? ''

  try {
    await ensureUser(userId)
    const customerId = await getOrCreateStripeCustomer(userId, email)
    const url = await createSubscriptionCheckout({
      customerId, userId, plan, billing,
      cancelUrl: `${process.env.NEXT_PUBLIC_APP_URL ?? 'https://fakturo.online'}/dashboard`,
    })
    return NextResponse.json({ url }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    const busy = error instanceof Error && error.message === 'CHECKOUT_BUSY'
    logRuntimeError({ source: 'handled', area: 'payments', code: 'BILLING_REQUEST_FAILED', method: 'POST', status: busy ? 409 : 503 })
    return NextResponse.json({ error: busy ? 'CHECKOUT_BUSY' : 'CHECKOUT_UNAVAILABLE' }, { status: busy ? 409 : 503 })
  }
}
