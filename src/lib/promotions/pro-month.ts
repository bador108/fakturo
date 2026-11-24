import type Stripe from 'stripe'

export type ProMonthOffer = {
  status: 'available' | 'exhausted' | 'unavailable'
  /** Real codes only for a signed-in account; anonymous visitors always get an empty list. */
  codes: string[]
  /** Number of codes that can still be redeemed, safe to show publicly. */
  remaining: number
  total: number
  /** Regular monthly price in CZK, not Stripe's minor currency units. */
  monthlyAmount: number
  currency: 'CZK'
}

export const PRO_MONTH_CHECKOUT = '/checkout?plan=pro&billing=monthly'
export const PRO_MONTH_CODES = [
  'FAKTURO-WVA8XH',
  'FAKTURO-T4B42H',
  'FAKTURO-BZ6QAF',
  'FAKTURO-4V4RZU',
  'FAKTURO-MKJ8Y6',
] as const

export function unavailableProMonthOffer(): ProMonthOffer {
  return { status: 'unavailable', codes: [], remaining: 0, total: PRO_MONTH_CODES.length, monthlyAmount: 0, currency: 'CZK' }
}

/**
 * What one request may see. Anonymous visitors learn only whether the campaign runs and how
 * many codes remain; the codes themselves require a signed-in account.
 */
export function visibleProMonthOffer(offer: ProMonthOffer, signedIn: boolean): ProMonthOffer {
  return { ...offer, codes: signedIn ? [...offer.codes] : [] }
}

const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && Number(value) >= 0
const beforeDeadline = (value: number | null, now: number) => value === null || Number.isSafeInteger(value) && value > now

/** Evaluate provider facts only; copying a code never reserves or consumes it. */
export function evaluateProMonthOffer(
  price: Stripe.Price,
  promotions: readonly Stripe.PromotionCode[],
  now = Math.floor(Date.now() / 1000),
): ProMonthOffer {
  const unavailable = unavailableProMonthOffer()
  const product = price.product
  if (!price.active || !price.livemode || price.currency !== 'czk' || price.type !== 'recurring' ||
    price.billing_scheme !== 'per_unit' || !isCount(price.unit_amount) || price.unit_amount <= 0 ||
    price.recurring?.interval !== 'month' || price.recurring.interval_count !== 1 ||
    price.recurring.usage_type !== 'licensed' || price.custom_unit_amount || price.transform_quantity ||
    typeof product === 'string' || product.deleted || !product.active || !product.livemode) return unavailable

  const byCode = new Map<string, Stripe.PromotionCode>()
  for (const promotion of promotions) {
    const code = promotion.code?.toUpperCase()
    if (!(PRO_MONTH_CODES as readonly string[]).includes(code) || byCode.has(code)) return unavailable
    byCode.set(code, promotion)
  }
  if (byCode.size !== PRO_MONTH_CODES.length) return unavailable

  const eligible: { code: string; couponId: string }[] = []
  const couponCapacity = new Map<string, number>()
  let exhausted = 0
  for (const code of PRO_MONTH_CODES) {
    const promotion = byCode.get(code)!
    const coupon = promotion.promotion?.coupon
    const restrictions = promotion.restrictions
    if (!promotion.livemode || promotion.promotion?.type !== 'coupon' || !coupon || typeof coupon === 'string' ||
      coupon.deleted !== undefined || !coupon.livemode || coupon.percent_off !== 100 || coupon.amount_off !== null ||
      !(coupon.duration === 'once' || coupon.duration === 'repeating' && coupon.duration_in_months === 1) ||
      promotion.max_redemptions !== 1 || !isCount(promotion.times_redeemed) || !isCount(coupon.times_redeemed) ||
      coupon.max_redemptions !== null && (!isCount(coupon.max_redemptions) || coupon.max_redemptions < 1) ||
      promotion.customer || promotion.customer_account || !restrictions || restrictions.first_time_transaction !== false ||
      restrictions.minimum_amount !== null || restrictions.minimum_amount_currency !== null ||
      restrictions.currency_options && Object.keys(restrictions.currency_options).length > 0 ||
      coupon.applies_to && !coupon.applies_to.products.includes(product.id)) continue

    const remaining = coupon.max_redemptions === null ? Infinity : Math.max(0, coupon.max_redemptions - coupon.times_redeemed)
    // A shared coupon can have fewer remaining redemptions than unused codes.
    couponCapacity.set(coupon.id, Math.min(couponCapacity.get(coupon.id) ?? Infinity, remaining))
    if (promotion.times_redeemed >= promotion.max_redemptions || remaining === 0) {
      exhausted++
      continue
    }
    if (!promotion.active || !coupon.valid || !beforeDeadline(promotion.expires_at, now) || !beforeDeadline(coupon.redeem_by, now)) continue
    eligible.push({ code, couponId: coupon.id })
  }

  const codes = eligible.filter(({ couponId }) => {
    const capacity = couponCapacity.get(couponId) ?? 0
    if (capacity <= 0) return false
    couponCapacity.set(couponId, capacity - 1)
    return true
  }).map(({ code }) => code)

  return {
    status: codes.length ? 'available' : exhausted === PRO_MONTH_CODES.length ? 'exhausted' : 'unavailable',
    codes,
    remaining: codes.length,
    total: PRO_MONTH_CODES.length,
    monthlyAmount: codes.length || exhausted === PRO_MONTH_CODES.length ? price.unit_amount / 100 : 0,
    currency: 'CZK',
  }
}
