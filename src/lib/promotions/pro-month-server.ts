import 'server-only'
import Stripe from 'stripe'
import { unstable_cache } from 'next/cache'
import { logRuntimeError } from '@/lib/runtime-log'
import { evaluateProMonthOffer, PRO_MONTH_CODES, unavailableProMonthOffer, type ProMonthOffer } from './pro-month'

const REQUEST_OPTIONS = { timeout: 2000, maxNetworkRetries: 0 }
const MAX_SNAPSHOT_AGE_MS = 60_000

async function readOffer(priceId: string, codes: readonly string[]) {
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, REQUEST_OPTIONS)
  const [price, results] = await Promise.all([
    stripe.prices.retrieve(priceId, { expand: ['product'] }, REQUEST_OPTIONS),
    Promise.all(codes.map(code => stripe.promotionCodes.list({ code, limit: 10, expand: ['data.promotion.coupon.applies_to'] }, REQUEST_OPTIONS))),
  ])
  if (price.id !== priceId) throw new Error('PROMOTION_UNVERIFIABLE')
  const promotions = await Promise.all(results.map(async (result, index) => {
    const matches = result.data.filter(promotion => promotion.code.toUpperCase() === codes[index])
    if (result.has_more || matches.length !== 1) throw new Error('PROMOTION_UNVERIFIABLE')
    const promotion = matches[0]
    const coupon = promotion.promotion?.coupon
    if (typeof coupon === 'string') {
      return { ...promotion, promotion: { ...promotion.promotion, coupon: await stripe.coupons.retrieve(coupon, { expand: ['applies_to'] }, REQUEST_OPTIONS) } }
    }
    return promotion
  }))
  return evaluateProMonthOffer(price, promotions)
}

type OfferSnapshot = { offer: ProMonthOffer; checkedAt: number }

async function readFreshOffer(priceId: string, codes: readonly string[]): Promise<OfferSnapshot> {
  let deadline: ReturnType<typeof setTimeout> | undefined
  try {
    const offer = await Promise.race([
      readOffer(priceId, codes),
      new Promise<never>((_, reject) => { deadline = setTimeout(() => reject(new Error('PROMOTION_TIMEOUT')), 5000) }),
    ])
    return { offer, checkedAt: Date.now() }
  } catch {
    // Resolve with an unavailable result: provider outages must not preserve an
    // old successful offer through Next's stale-on-error cache behaviour.
    logRuntimeError({ source: 'dependency', area: 'payments', code: 'PROVIDER_REQUEST_FAILED', method: 'GET', status: 503 })
    return { offer: unavailableProMonthOffer(), checkedAt: Date.now() }
  } finally {
    if (deadline) clearTimeout(deadline)
  }
}

// Next serves stale cache entries while its callback revalidates in the
// background. Share that in-flight read with callers that need to await fresh
// provider facts, and with concurrent requests in the same server instance.
const pendingReads = new Map<string, Promise<OfferSnapshot>>()
function refreshOffer(priceId: string, codes: readonly string[]): Promise<OfferSnapshot> {
  const key = JSON.stringify([priceId, codes])
  const pending = pendingReads.get(key)
  if (pending) return pending
  const request = readFreshOffer(priceId, codes).finally(() => {
    if (pendingReads.get(key) === request) pendingReads.delete(key)
  })
  pendingReads.set(key, request)
  return request
}

const readCachedOffer = unstable_cache(refreshOffer, ['fakturo-pro-month-offer-v2'], { revalidate: 30 })

export async function getProMonthOffer() {
  const key = process.env.STRIPE_SECRET_KEY
  const priceId = process.env.STRIPE_PRO_MONTHLY_PRICE_ID
  // CI/test placeholders never contact payment providers. No keys enter cache
  // arguments or the response; only the configured price and public code list do.
  if (!key || !/^(?:sk|rk)_live_/.test(key) || !priceId || !/^price_[A-Za-z0-9]+$/.test(priceId)) return unavailableProMonthOffer()
  try {
    let snapshot = await readCachedOffer(priceId, PRO_MONTH_CODES)
    // The first visit after an idle period can receive a stale snapshot even
    // when Stripe is healthy. Await the shared refresh rather than hiding the
    // campaign until another visitor happens to request it.
    if (Date.now() - snapshot.checkedAt > MAX_SNAPSHOT_AGE_MS) snapshot = await refreshOffer(priceId, PRO_MONTH_CODES)
    return snapshot.offer
  } catch {
    return unavailableProMonthOffer()
  }
}
