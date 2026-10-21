import Stripe from 'stripe'
import { logRuntimeError } from '@/lib/runtime-log'
import { createHash } from 'node:crypto'
import { createServiceClient } from '@/lib/supabase'

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)

export const OWNER_EMAIL = 'vaclav.urbanec2@gmail.com'

const normEmail = (email?: string | null) => (email ?? '').trim().toLowerCase()

// Adminská práva — stránka Zprávy (zprávy od všech uživatelů) a ruční spuštění upomínek.
// Jen vlastník a provozovatel appky.
const ADMIN_EMAILS = [OWNER_EMAIL, 'vaclav.urbanec3@gmail.com', 'jirizahradka95@gmail.com']

// Emaily s natvrdo přiděleným Pro plánem navždy bez ohledu na Stripe: admini + ručně darované
// účty. Dává jen plán, žádná adminská práva. Funguje i pro email, co se ještě nezaregistroval —
// getEffectivePlan() kontroluje email, ne uloženou hodnotu plan.
const PRO_OVERRIDE_EMAILS = [...ADMIN_EMAILS, 'jasminaanaagrehova@gmail.com']

export function isProOverride(email?: string | null): boolean {
  return !!email && PRO_OVERRIDE_EMAILS.includes(normEmail(email))
}

export function isAdmin(email?: string | null): boolean {
  return !!email && ADMIN_EMAILS.includes(normEmail(email))
}

/** Vlastník a ručně přidělené účty mají vždy pro plán bez ohledu na Stripe */
export function getEffectivePlan(plan: string, email?: string | null): string {
  if (isProOverride(email)) return 'pro'
  return plan
}

/** Jen vlastník appky (bez ručně přidělených Pro účtů) — admin akce jako generování slevových kuponů. */
export function isAppOwner(email?: string | null): boolean {
  return !!email && [OWNER_EMAIL, 'vaclav.urbanec3@gmail.com'].includes(email)
}

export function getPriceId(plan: 'start' | 'pro', billing: 'monthly' | 'annual'): string {
  if (plan === 'start') {
    return billing === 'annual'
      ? process.env.STRIPE_START_ANNUAL_PRICE_ID!
      : process.env.STRIPE_START_MONTHLY_PRICE_ID!
  }
  return billing === 'annual'
    ? process.env.STRIPE_PRO_ANNUAL_PRICE_ID!
    : process.env.STRIPE_PRO_MONTHLY_PRICE_ID!
}

/** Plán podle ceny předplatného (měsíční i roční cena Start / Pro), null = neznámá cena. */
export function planFromPriceId(priceId?: string | null): 'start' | 'pro' | null {
  if (!priceId) return null
  if (priceId === process.env.STRIPE_START_MONTHLY_PRICE_ID || priceId === process.env.STRIPE_START_ANNUAL_PRICE_ID) return 'start'
  if (priceId === process.env.STRIPE_PRO_MONTHLY_PRICE_ID || priceId === process.env.STRIPE_PRO_ANNUAL_PRICE_ID) return 'pro'
  return null
}

interface CheckoutOptions {
  customerId: string
  userId: string
  plan: 'start' | 'pro'
  billing: 'monthly' | 'annual'
  cancelUrl: string
}

// Vzhled platební brány: značka Fakturo místo názvu Stripe účtu, barvy a font podle webu.
// Obrázky musí být veřejně dostupné, proto vždy produkční doména (ne localhost / preview).
type CheckoutParams = NonNullable<Parameters<typeof stripe.checkout.sessions.create>[0]>

const CHECKOUT_LOOK: Pick<CheckoutParams, 'branding_settings' | 'wallet_options' | 'custom_text'> = {
  branding_settings: {
    display_name: 'Fakturo',
    logo: { type: 'url', url: 'https://fakturo.online/logo.png' },
    icon: { type: 'url', url: 'https://fakturo.online/checkout-icon.png' },
    background_color: '#fafaf8',
    button_color: '#0c0c0e',
    border_style: 'rounded',
    font_family: 'be_vietnam_pro',
  },
  // bez Link tlačítka a "Uložit mé údaje" — karta, Apple Pay a Google Pay zůstávají
  wallet_options: { link: { display: 'never' } },
  custom_text: {
    submit: { message: 'Předplatné vypneš kdykoliv v Nastavení jedním přepínačem. Doběhne do konce zaplaceného období a pak už nic neplatíš.' },
  },
}

/** Existing subscriptions are managed in the portal, never by opening a second subscription. */
export async function createSubscriptionCheckout({ customerId, userId, plan, billing, cancelUrl }: CheckoutOptions): Promise<string> {
  const db = createServiceClient()
  const params: CheckoutParams = {
    customer: customerId,
    mode: 'subscription',
    payment_method_types: ['card'],
    line_items: [{ price: getPriceId(plan, billing), quantity: 1 }],
    // slevový kupon jde zadat jen u měsíční platby — kupon "1 měsíc zdarma" (100 % na první
    // platbu) by u roční platby dal zdarma celý rok
    allow_promotion_codes: billing === 'monthly',
    success_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard?upgraded=1`,
    cancel_url: cancelUrl,
    metadata: { userId, plan },
    subscription_data: { metadata: { userId } },
    locale: 'cs',
    expires_at: Math.floor(Date.now() / 1000) + 60 * 60,
  }
  // The database lease serializes different plan choices; the stored parameters and
  // attempt ID make a retry after an ambiguous Stripe timeout the exact same request.
  const { data: claimed, error: claimError } = await db.rpc('claim_billing_checkout', { p_user_id: userId, p_parameters: { ...params, ...CHECKOUT_LOOK } })
  if (claimError || !claimed) throw new Error('CHECKOUT_UNAVAILABLE')
  if (claimed.status !== 'claimed') throw new Error('CHECKOUT_BUSY')
  const leaseToken = String(claimed.lease_token)
  let attempt = claimed as { attempt_id: string; parameters: CheckoutParams; stripe_session_id: string | null }
  const createSession = (value: typeof attempt) => stripe.checkout.sessions.create({ ...value.parameters, metadata: { ...value.parameters.metadata, checkoutAttempt: value.attempt_id } }, { idempotencyKey: `fakturo-checkout/${value.attempt_id}` })
  const expireSession = (id: string) => stripe.checkout.sessions.expire(id, {}, { idempotencyKey: `fakturo-checkout-expire/${id}` })
  try {
    if (attempt.parameters.customer !== customerId) throw new Error('CHECKOUT_UNAVAILABLE')
    const ownedSessions: Stripe.Checkout.Session[] = []
    for await (const session of stripe.checkout.sessions.list({ customer: customerId, limit: 100 })) {
      if (session.mode === 'subscription' && session.metadata?.userId === userId) ownedSessions.push(session)
    }
    for await (const subscription of stripe.subscriptions.list({ customer: customerId, status: 'all', limit: 100 })) {
      if (!['canceled', 'incomplete_expired'].includes(subscription.status)) {
        // Close unpaid checkouts left by the old implementation as well. They
        // must not stay payable once an existing subscription is being managed.
        for (const open of ownedSessions.filter(session => session.status === 'open')) await expireSession(open.id)
        return (await stripe.billingPortal.sessions.create({ customer: customerId, return_url: cancelUrl })).url
      }
    }
    const recovered = ownedSessions.find(session => session.id === attempt.stripe_session_id || session.metadata?.checkoutAttempt === attempt.attempt_id)
    for (const open of ownedSessions.filter(session => session.status === 'open' && session.id !== recovered?.id)) await expireSession(open.id)
    // Recover the previous attempt first, including when Stripe accepted its POST
    // but the function died before saving the session ID.
    if (recovered || attempt.stripe_session_id || Number(attempt.parameters.expires_at) > Math.floor(Date.now() / 1000)) {
      // Stripe requires expires_at >= 30 minutes from creation. An unresolved
      // request in its final 30 minutes is held until expiration, never replaced
      // with a fresh key while its outcome might still be ambiguous.
      if (!recovered && !attempt.stripe_session_id && Number(attempt.parameters.expires_at) < Math.floor(Date.now() / 1000) + 30 * 60) throw new Error('CHECKOUT_BUSY')
      const previous = recovered ?? (attempt.stripe_session_id
        ? await stripe.checkout.sessions.retrieve(attempt.stripe_session_id)
        : await createSession(attempt))
      const sameChoice = JSON.stringify(attempt.parameters.line_items) === JSON.stringify(params.line_items) && attempt.parameters.cancel_url === cancelUrl
      if (previous.status === 'complete') {
        const reference = previous.subscription
        if (!reference) throw new Error('CHECKOUT_UNAVAILABLE')
        const subscription = typeof reference === 'string' ? await stripe.subscriptions.retrieve(reference) : reference
        if (!['canceled', 'incomplete_expired'].includes(subscription.status)) return (await stripe.billingPortal.sessions.create({ customer: customerId, return_url: cancelUrl })).url
      }
      if (previous.status === 'open' && sameChoice && previous.url) {
        const { error } = await db.from('billing_checkout_attempts').update({ stripe_session_id: previous.id }).eq('user_id', userId).eq('lease_token', leaseToken).select('user_id').single()
        if (error) throw new Error('CHECKOUT_UNAVAILABLE')
        return previous.url
      }
      if (previous.status === 'open') await expireSession(previous.id)
    }
    const { data: rotated, error: rotateError } = await db.rpc('rotate_billing_checkout', { p_user_id: userId, p_lease_token: leaseToken, p_parameters: { ...params, ...CHECKOUT_LOOK } })
    if (rotateError || !rotated) throw new Error('CHECKOUT_UNAVAILABLE')
    attempt = rotated
    const session = await createSession(attempt)
    const { error } = await db.from('billing_checkout_attempts').update({ stripe_session_id: session.id }).eq('user_id', userId).eq('lease_token', leaseToken).select('user_id').single()
    if (error || !session.url) throw new Error('CHECKOUT_UNAVAILABLE')
    return session.url
  } finally {
    const { error } = await db.rpc('release_billing_checkout', { p_user_id: userId, p_lease_token: leaseToken })
    if (error) logRuntimeError({ source: 'handled', area: 'payments', code: 'DATABASE_QUERY_FAILED' })
  }
}

export async function getOrCreateStripeCustomer(
  userId: string,
  email: string
): Promise<string> {
  const db = createServiceClient()

  const { data: user, error: readError } = await db
    .from('users')
    .select('stripe_customer_id, email')
    .eq('id', userId)
    .single()

  if (readError || !user) throw new Error('BILLING_USER_UNAVAILABLE')
  if (user.stripe_customer_id) return user.stripe_customer_id

  const customer = await stripe.customers.create({ email: user.email || email, metadata: { userId } }, {
    idempotencyKey: `fakturo-customer/${createHash('sha256').update(userId).digest('hex')}`,
  })

  const { data: saved, error: writeError } = await db
    .from('users')
    .update({ stripe_customer_id: customer.id })
    .eq('id', userId)
    .is('stripe_customer_id', null)
    .select('stripe_customer_id')
    .maybeSingle()

  if (writeError) throw new Error('BILLING_USER_UNAVAILABLE')
  if (saved?.stripe_customer_id) return saved.stripe_customer_id
  const { data: winner, error: winnerError } = await db.from('users').select('stripe_customer_id').eq('id', userId).single()
  if (winnerError || !winner?.stripe_customer_id) throw new Error('BILLING_USER_UNAVAILABLE')

  return winner.stripe_customer_id
}
