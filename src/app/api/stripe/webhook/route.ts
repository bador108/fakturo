import { NextResponse } from 'next/server'
import { logRuntimeError } from '@/lib/runtime-log'
import type Stripe from 'stripe'
import { stripe, isProOverride, planFromPriceId } from '@/lib/stripe'
import { createServiceClient } from '@/lib/supabase'

const SYNC_EVENTS = new Set(['checkout.session.completed', 'checkout.session.async_payment_succeeded', 'customer.subscription.created', 'customer.subscription.updated', 'customer.subscription.deleted'])
const objectId = (value: unknown) => typeof value === 'string' ? value : value && typeof value === 'object' && 'id' in value && typeof value.id === 'string' ? value.id : null

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  if (!secret) return NextResponse.json({ error: 'Webhook unavailable' }, { status: 503 })
  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(await req.text(), req.headers.get('stripe-signature') ?? '', secret)
  } catch {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }
  if (!SYNC_EVENTS.has(event.type)) return NextResponse.json({ received: true })
  const customerId = objectId((event.data.object as unknown as { customer?: unknown }).customer)
  if (!customerId) return NextResponse.json({ error: 'Invalid billing event' }, { status: 400 })

  const db = createServiceClient()
  let leaseToken: string | null = null
  try {
    // Serialize per customer BEFORE fetching Stripe state. Replays and out-of-order
    // event payloads cannot overwrite a newer subscription snapshot.
    const { data: claim, error } = await db.rpc('claim_billing_webhook', { p_event_id: event.id, p_customer_id: customerId })
    if (error || !claim) throw new Error('BILLING_DATABASE_UNAVAILABLE')
    if (claim.status === 'duplicate') return NextResponse.json({ received: true })
    if (claim.status === 'unknown') {
      // The Stripe account can contain unrelated customers; never infer an app
      // principal from an email or assign an unbound customer to a user.
      const customer = await stripe.customers.retrieve(customerId)
      if (!customer.deleted && customer.metadata?.userId) throw new Error('BILLING_USER_MISSING')
      return NextResponse.json({ received: true, ignored: true })
    }
    if (claim.status !== 'claimed' || typeof claim.lease_token !== 'string') throw new Error('BILLING_BUSY')
    leaseToken = claim.lease_token
    let plan: 'free' | 'start' | 'pro' = 'free'
    let subscriptionId: string | null = null
    // Authoritative current state, not the historical event's status/price. A
    // legacy duplicate subscription must not remove access to another paid one.
    for await (const subscription of stripe.subscriptions.list({ customer: customerId, status: 'all', limit: 100 })) {
      if (['canceled', 'incomplete_expired'].includes(subscription.status)) continue
      const currentPlan = planFromPriceId(subscription.items.data[0]?.price.id)
      if (['active', 'trialing'].includes(subscription.status) && !currentPlan) throw new Error('UNKNOWN_BILLING_PRICE')
      if (['active', 'trialing'].includes(subscription.status) && currentPlan) {
        if (plan === 'free' || currentPlan === 'pro') { plan = currentPlan; subscriptionId = subscription.id }
      } else if (!subscriptionId) {
        subscriptionId = subscription.id
      }
    }
    if (isProOverride(claim.email)) plan = 'pro'
    const { data: completed, error: writeError } = await db.rpc('complete_billing_webhook', {
      p_event_id: event.id, p_customer_id: customerId, p_lease_token: leaseToken, p_plan: plan, p_subscription_id: subscriptionId,
    })
    if (writeError || completed !== true) throw new Error('BILLING_DATABASE_UNAVAILABLE')
    leaseToken = null
    return NextResponse.json({ received: true })
  } catch {
    // A non-2xx response asks Stripe to retry. No event is acknowledged until the
    // plan update and completed-event record commit together in the database.
    logRuntimeError({ source: 'handled', area: 'payments', code: 'BILLING_REQUEST_FAILED', method: 'POST', status: 503 })
    return NextResponse.json({ error: 'Billing synchronization unavailable' }, { status: 503 })
  } finally {
    if (leaseToken) {
      try {
        const { error } = await db.rpc('release_billing_webhook', { p_customer_id: customerId, p_lease_token: leaseToken })
        if (error) logRuntimeError({ source: 'handled', area: 'payments', code: 'DATABASE_QUERY_FAILED', method: 'POST' })
      } catch {
        logRuntimeError({ source: 'handled', area: 'payments', code: 'DATABASE_QUERY_FAILED', method: 'POST' })
      }
    }
  }
}
