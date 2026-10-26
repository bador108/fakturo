import 'server-only'
import Stripe from 'stripe'
import { unstable_cache } from 'next/cache'
import { logRuntimeError } from '@/lib/runtime-log'
import { evaluateProMonthOffer, PRO_MONTH_CODES, unavailableProMonthOffer } from './pro-month'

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

const readCachedOffer = unstable_cache(async (priceId: string, codes: readonly string[]) => {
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
}, ['fakturo-pro-month-offer-v1'], { revalidate: 30 })

export async function getProMonthOffer() {
  const key = process.env.STRIPE_SECRET_KEY
  const priceId = process.env.STRIPE_PRO_MONTHLY_PRICE_ID
  // CI/test placeholders never contact payment providers. No keys enter cache
  // arguments or the response; only the configured price and public code list do.
  if (!key || !/^(?:sk|rk)_live_/.test(key) || !priceId || !/^price_[A-Za-z0-9]+$/.test(priceId)) return unavailableProMonthOffer()
  try {
    const snapshot = await readCachedOffer(priceId, PRO_MONTH_CODES)
    if (Date.now() - snapshot.checkedAt > MAX_SNAPSHOT_AGE_MS) return unavailableProMonthOffer()
    return snapshot.offer
  } catch {
    return unavailableProMonthOffer()
  }
}
