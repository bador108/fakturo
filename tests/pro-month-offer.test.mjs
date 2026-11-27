import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { createRequire } from 'node:module'
import ts from 'typescript'

const require = createRequire(import.meta.url)
const clone = value => JSON.parse(JSON.stringify(value))
function load(file, mocks = {}, globals = {}) {
  const filename = path.resolve(file)
  const module = { exports: {} }
  const source = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText
  vm.runInNewContext(source, {
    module, exports: module.exports, URL, Request, Response, console, setTimeout, clearTimeout,
    require: name => {
      if (Object.hasOwn(mocks, name)) return mocks[name]
      if (name.startsWith('./')) return load(`${path.resolve(path.dirname(filename), name)}.ts`)
      return require(name)
    }, ...globals,
  }, { filename })
  return module.exports
}

const pure = load('src/lib/promotions/pro-month.ts')
const now = 1_800_000_000
const price = () => ({ id: 'price_promonth', active: true, livemode: true, currency: 'czk', type: 'recurring', billing_scheme: 'per_unit', unit_amount: 24900,
  recurring: { interval: 'month', interval_count: 1, usage_type: 'licensed' }, product: { id: 'prod_pro', active: true, livemode: true },
  custom_unit_amount: null, transform_quantity: null })
const coupon = () => ({ id: 'coupon_shared', object: 'coupon', valid: true, livemode: true, percent_off: 100, amount_off: null,
  duration: 'once', duration_in_months: null, redeem_by: null, max_redemptions: null, times_redeemed: 0, applies_to: { products: ['prod_pro'] }, metadata: { private: 'not-public' } })
const promotions = () => pure.PRO_MONTH_CODES.map((code, index) => ({ id: `promo_${index}`, code, active: true, livemode: true, expires_at: null,
  max_redemptions: 1, times_redeemed: 0, customer: null, customer_account: null,
  promotion: { type: 'coupon', coupon: coupon() }, restrictions: { first_time_transaction: false, minimum_amount: null, minimum_amount_currency: null }, metadata: { private: 'not-public' } }))
const evaluate = (promos = promotions(), selectedPrice = price()) => clone(pure.evaluateProMonthOffer(selectedPrice, promos, now))

test('Only the five verified one-use campaign codes are evaluated as available, with the regular monthly price in CZK', () => {
  assert.deepEqual(evaluate(), { status: 'available', codes: clone(pure.PRO_MONTH_CODES), remaining: 5, total: 5, monthlyAmount: 249, currency: 'CZK' })
  assert.equal(pure.PRO_MONTH_CHECKOUT, '/checkout?plan=pro&billing=monthly')
  assert.doesNotMatch(JSON.stringify(evaluate()), /promo_|coupon_|prod_|price_|metadata|not-public/)
  assert.equal(evaluate([...promotions(), { ...promotions()[0], code: 'NOT-A-CAMPAIGN-CODE' }]).status, 'unavailable')
  assert.equal(evaluate(promotions().slice(1)).status, 'unavailable')
  assert.equal(evaluate([promotions()[0], ...promotions().slice(0, 4)]).status, 'unavailable')
})

test('The free-month claim requires a live fixed monthly Pro price and an active product', () => {
  for (const change of [
    { active: false }, { livemode: false }, { currency: 'eur' }, { unit_amount: 0 }, { unit_amount: null }, { unit_amount: -1 },
    { billing_scheme: 'tiered' }, { type: 'one_time' }, { custom_unit_amount: {} }, { transform_quantity: {} },
    { recurring: { interval: 'year', interval_count: 1, usage_type: 'licensed' } },
    { recurring: { interval: 'month', interval_count: 2, usage_type: 'licensed' } },
    { recurring: { interval: 'month', interval_count: 1, usage_type: 'metered' } },
    { product: 'prod_pro' }, { product: { id: 'prod_pro', active: false, livemode: true } }, { product: { id: 'prod_pro', deleted: true } },
  ]) assert.equal(evaluate(promotions(), { ...price(), ...change }).status, 'unavailable', JSON.stringify(change))
})

test('Expired, restricted or changed promotions are never advertised as an unrestricted free month', () => {
  const changes = [
    promo => { promo.active = false }, promo => { promo.livemode = false }, promo => { promo.expires_at = now },
    promo => { promo.customer = 'cus_private' }, promo => { promo.customer_account = 'acct_private' },
    promo => { promo.max_redemptions = null }, promo => { promo.max_redemptions = 2 },
    promo => { promo.restrictions.first_time_transaction = true }, promo => { promo.restrictions.minimum_amount = 100 },
    promo => { promo.restrictions.minimum_amount_currency = 'czk' }, promo => { promo.restrictions.currency_options = { czk: { minimum_amount: 100 } } },
    promo => { promo.promotion.coupon.valid = false }, promo => { promo.promotion.coupon.livemode = false },
    promo => { promo.promotion.coupon.percent_off = 50 }, promo => { promo.promotion.coupon.amount_off = 24900 },
    promo => { promo.promotion.coupon.duration = 'forever' }, promo => { promo.promotion.coupon.duration = 'repeating'; promo.promotion.coupon.duration_in_months = 2 },
    promo => { promo.promotion.coupon.redeem_by = now }, promo => { promo.promotion.coupon.applies_to.products = ['prod_other'] },
    promo => { promo.promotion.coupon = 'coupon_unexpanded' },
  ]
  for (const change of changes) {
    const list = promotions(); list.forEach(change)
    const offer = evaluate(list)
    assert.equal(offer.status, 'unavailable', String(change))
    assert.deepEqual(offer.codes, [])
  }
  const repeating = promotions()
  repeating.forEach(promo => { promo.promotion.coupon.duration = 'repeating'; promo.promotion.coupon.duration_in_months = 1 })
  assert.equal(evaluate(repeating).status, 'available')
})

test('Used codes and shared coupon limits reduce availability without pretending a copy reserves a code', () => {
  const list = promotions()
  list[0].times_redeemed = 1; list[0].active = false
  assert.deepEqual(evaluate(list).codes, clone(pure.PRO_MONTH_CODES.slice(1)))
  list.forEach(promo => { promo.times_redeemed = 1; promo.active = false })
  assert.equal(evaluate(list).status, 'exhausted')
  const shared = promotions()
  shared.forEach(promo => { promo.promotion.coupon.max_redemptions = 5; promo.promotion.coupon.times_redeemed = 3 })
  assert.equal(evaluate(shared).codes.length, 2)
  shared.forEach(promo => { promo.promotion.coupon.times_redeemed = 5; promo.promotion.coupon.valid = false; promo.active = false })
  assert.equal(evaluate(shared).status, 'exhausted')
  assert.equal(evaluate().codes.length, 5)
})

function serverFixture({ key = 'sk_live_fixture', selectedPriceId = 'price_promonth', fail = false, unexpanded = false, hang = false, couponProduct = 'prod_pro', backgroundRefresh = true } = {}) {
  const calls = [], errors = []
  let cached = null, checkTime = Date.now(), stale = false, refreshPending = null
  const list = promotions()
  list.forEach(promo => { promo.promotion.coupon.applies_to.products = [couponProduct] })
  const sdk = {
    prices: { retrieve: async (...args) => { calls.push(['price', ...args]); if (fail) throw new Error('provider-private-error'); if (hang) return new Promise(() => {}); return price() } },
    // Like Stripe, leave applies_to out unless explicitly requested, even when
    // the promotion's parent coupon is otherwise expanded.
    promotionCodes: { list: async (...args) => {
      calls.push(['promotion', ...args])
      const promo = clone(list.find(p => p.code === args[0].code))
      if (!args[0].expand?.includes('data.promotion.coupon.applies_to')) delete promo.promotion.coupon.applies_to
      if (unexpanded) promo.promotion.coupon = 'coupon_shared'
      return { data: [promo], has_more: false }
    } },
    coupons: { retrieve: async (...args) => {
      calls.push(['coupon', ...args])
      const expanded = coupon()
      expanded.applies_to.products = [couponProduct]
      if (!args[1].expand?.includes('applies_to')) delete expanded.applies_to
      return expanded
    } },
  }
  class Clock extends Date { static now() { return checkTime } }
  const server = load('src/lib/promotions/pro-month-server.ts', {
    'server-only': {}, stripe: function Stripe() { return sdk },
    'next/cache': { unstable_cache: (callback, keys, options) => {
      assert.deepEqual(clone(keys), ['fakturo-pro-month-offer-v2']); assert.equal(options.revalidate, 30)
      return async (...args) => {
        // Separate cold requests can all miss Next's cache before any result is
        // stored; the provider helper, not this mock, must coalesce them.
        if (!cached) {
          const fresh = await callback(...args)
          cached = Promise.resolve(fresh)
          return fresh
        }
        const result = await cached
        // Match Next's request-context behaviour: a stale hit starts a callback
        // revalidation but returns the old snapshot to this caller immediately.
        if (stale && backgroundRefresh && !refreshPending) {
          refreshPending = callback(...args).then(fresh => {
            cached = Promise.resolve(fresh)
            stale = false
            return fresh
          }).finally(() => { refreshPending = null })
        }
        return result
      }
    } },
    '@/lib/runtime-log': { logRuntimeError: entry => errors.push(clone(entry)) },
  }, {
    process: { env: { STRIPE_SECRET_KEY: key, STRIPE_PRO_MONTHLY_PRICE_ID: selectedPriceId } }, Date: Clock,
    ...(hang ? { setTimeout: (callback, duration) => { assert.equal(duration, 5000); queueMicrotask(callback); return 1 }, clearTimeout() {} } : {}),
  })
  return {
    server, calls, errors,
    age: (milliseconds = 61_000) => { checkTime += milliseconds; stale = true },
    failProvider: () => { fail = true },
    advance: () => { checkTime += 1000 },
    waitForBackground: () => refreshPending,
  }
}

test('Public availability performs bounded fixed read-only provider queries and caches the sanitized result', async () => {
  const f = serverFixture({ unexpanded: true })
  assert.equal((await f.server.getProMonthOffer()).status, 'available')
  await f.server.getProMonthOffer()
  assert.equal(f.calls.filter(([method]) => method === 'price').length, 1)
  assert.equal(f.calls.filter(([method]) => method === 'promotion').length, 5)
  assert.deepEqual(f.calls.filter(([method]) => method === 'promotion').map(([, params]) => params.code), clone(pure.PRO_MONTH_CODES))
  for (const [, params] of f.calls.filter(([method]) => method === 'promotion')) assert.deepEqual(clone(params.expand), ['data.promotion.coupon.applies_to'])
  for (const [, , params] of f.calls.filter(([method]) => method === 'coupon')) assert.deepEqual(clone(params.expand), ['applies_to'])
  for (const call of f.calls) { const options = call.at(-1); assert.equal(options.timeout, 2000); assert.equal(options.maxNetworkRetries, 0) }
  assert.doesNotMatch(JSON.stringify(await f.server.getProMonthOffer()), /provider-private|coupon_|promo_|price_|prod_|sk_live|not-public/)
})

test('The first request after an idle cache awaits its existing background refresh and still shows available codes', async () => {
  const f = serverFixture()
  assert.equal((await f.server.getProMonthOffer()).status, 'available')
  f.age()
  const offers = await Promise.all(Array.from({ length: 8 }, () => f.server.getProMonthOffer()))
  assert.ok(offers.every(offer => offer.status === 'available' && offer.codes.length === 5))
  await f.waitForBackground()
  assert.equal(f.calls.filter(([method]) => method === 'price').length, 2)
  assert.equal(f.calls.filter(([method]) => method === 'promotion').length, 10)
  assert.equal((await f.server.getProMonthOffer()).status, 'available')
  assert.equal(f.calls.filter(([method]) => method === 'price').length, 2)
})

test('An old snapshot is refreshed even if the cache layer does not start background revalidation', async () => {
  const f = serverFixture({ backgroundRefresh: false })
  await f.server.getProMonthOffer()
  f.age()
  assert.equal((await f.server.getProMonthOffer()).status, 'available')
  assert.equal(f.calls.filter(([method]) => method === 'price').length, 2)
})

test('A stale successful snapshot never masks a provider outage during the awaited refresh', async () => {
  const f = serverFixture()
  await f.server.getProMonthOffer()
  f.age()
  f.failProvider()
  const offers = await Promise.all(Array.from({ length: 8 }, () => f.server.getProMonthOffer()))
  assert.ok(offers.every(offer => offer.status === 'unavailable' && offer.codes.length === 0))
  await f.waitForBackground()
  assert.equal(f.calls.filter(([method]) => method === 'price').length, 2)
  assert.equal(f.errors.length, 1)
  assert.equal((await f.server.getProMonthOffer()).status, 'unavailable')
})

test('Concurrent cold-cache requests share one provider read rather than issuing a batch per visitor', async () => {
  const f = serverFixture()
  const offers = await Promise.all(Array.from({ length: 8 }, () => f.server.getProMonthOffer()))
  assert.ok(offers.every(offer => offer.status === 'available'))
  assert.equal(f.calls.filter(([method]) => method === 'price').length, 1)
  assert.equal(f.calls.filter(([method]) => method === 'promotion').length, 5)
})

test('Explicit coupon scope expansion prevents advertising a discount restricted to a different product', async () => {
  for (const unexpanded of [false, true]) {
    const f = serverFixture({ couponProduct: 'prod_other', unexpanded })
    const offer = await f.server.getProMonthOffer()
    assert.equal(offer.status, 'unavailable')
    assert.deepEqual(clone(offer.codes), [])
    assert.equal(f.calls.filter(([method]) => method === 'promotion').length, 5)
  }
})

test('Provider errors resolve to unavailable rather than preserving a successful stale offer or leaking details', async () => {
  const f = serverFixture({ fail: true })
  const offer = await f.server.getProMonthOffer()
  assert.equal(offer.status, 'unavailable')
  assert.equal(offer.codes.length, 0)
  assert.equal(f.errors.length, 1)
  assert.doesNotMatch(JSON.stringify(f.errors), /private-error|sk_live_fixture/)
  await f.server.getProMonthOffer()
  assert.equal(f.calls.filter(([method]) => method === 'price').length, 1)
  for (const key of [undefined, '', 'sk_test_fixture', 'ci-placeholder']) {
    const placeholder = serverFixture({ key: key ?? '' })
    assert.equal((await placeholder.server.getProMonthOffer()).status, 'unavailable')
    assert.equal(placeholder.calls.length, 0)
  }
})

test('A stalled provider is bounded by the overall deadline and cannot keep the public request pending', async () => {
  const f = serverFixture({ hang: true })
  assert.equal((await f.server.getProMonthOffer()).status, 'unavailable')
  assert.equal(f.errors.length, 1)
})

function routeFixture(userId) {
  const expected = evaluate()
  let calls = 0
  const route = load('src/app/api/promotions/pro-month/route.ts', {
    '@clerk/nextjs/server': { auth: async () => ({ userId }) },
    'next/server': { NextResponse: { json: (body, init) => Response.json(body, init) } },
    '@/lib/promotions/pro-month-server': { getProMonthOffer: async (...args) => { calls++; assert.equal(args.length, 0); return expected } },
    '@/lib/promotions/pro-month': pure,
  })
  return { route, expected, calls: () => calls }
}

test('Anonymous visitors get campaign status and the remaining count, never the codes', async () => {
  const f = routeFixture(null)
  const response = await f.route.GET(new Request('https://fakturo.test/api/promotions/pro-month?code=private-other-campaign'))
  assert.equal(response.status, 200)
  const body = await response.json()
  assert.deepEqual(body, { ...f.expected, codes: [] })
  assert.equal(body.remaining, 5)
  assert.doesNotMatch(JSON.stringify(body), /FAKTURO-[A-Z0-9]{6}/)
  for (const code of pure.PRO_MONTH_CODES) assert.ok(!JSON.stringify(body).includes(code))
  assert.equal(f.calls(), 1)
  assert.equal(f.route.POST, undefined)
})

test('A signed-in account gets the codes, and per-user responses are never cached publicly', async () => {
  const signedIn = routeFixture('user_member')
  const response = await signedIn.route.GET(new Request('https://fakturo.test/api/promotions/pro-month'))
  assert.deepEqual(await response.json(), signedIn.expected)
  for (const r of [response, await routeFixture(null).route.GET(new Request('https://fakturo.test/api/promotions/pro-month'))]) {
    assert.equal(r.headers.get('cache-control'), 'private, no-store')
    assert.match(r.headers.get('vary') ?? '', /Cookie/)
  }
})

test('visibleProMonthOffer strips codes for visitors and keeps unavailable offers empty', () => {
  const offer = evaluate()
  assert.deepEqual(clone(pure.visibleProMonthOffer(offer, false)), { ...offer, codes: [] })
  assert.deepEqual(clone(pure.visibleProMonthOffer(offer, true)), offer)
  assert.deepEqual(clone(pure.visibleProMonthOffer(pure.unavailableProMonthOffer(), true).codes), [])
  assert.equal(pure.unavailableProMonthOffer().remaining, 0)
})

test('The promo status route no longer bypasses Clerk, so the route can see who is signed in', () => {
  let clerkCalls = 0
  const { default: middleware } = load('src/middleware.ts', {
    '@clerk/nextjs/server': { clerkMiddleware: () => () => { clerkCalls++; return 'clerk' }, createRouteMatcher: () => () => false },
    'next/server': { NextResponse: { next: () => 'bypass' } },
    'next-intl/middleware': { __esModule: true, default: () => () => 'localized' },
    '@/i18n/routing': { routing: {} },
    '@/lib/countries': { LOCALES: ['cs', 'en'], DEFAULT_LOCALE: 'cs' },
    '@/lib/seo/landing-routes': { LANDING_LOCALES: ['cs', 'en'], LANDING_SLUGS: [], isCsOnlyPath: () => false },
    '@/lib/seo/consolidations': { consolidationDestination: () => null },
    '@/lib/auth/return-to': { safeAuthReturnTo: () => '/dashboard' },
  })
  const request = (pathname, method = 'GET') => ({ nextUrl: { pathname }, method, cookies: { get: () => undefined }, headers: { get: () => null } })
  for (const method of ['GET', 'POST']) assert.equal(middleware(request('/api/promotions/pro-month', method), {}), 'clerk')
  assert.equal(clerkCalls, 2)
  const source = fs.readFileSync('src/middleware.ts', 'utf8')
  assert.doesNotMatch(source, /pathname === '\/api\/promotions\/pro-month'/)
  // Public (not protected) so anonymous visitors still get the status; the route decides what they see.
  assert.match(source, /'\/api\/promotions\/pro-month',/)
})

test('The homepage card asks visitors to sign in before showing codes and returns them to the homepage', () => {
  const tsx = fs.readFileSync('src/components/home/ProMonthOffer.tsx', 'utf8')
  assert.match(tsx, /authReturnHref\('\/sign-up', '\/'\)/)
  assert.match(tsx, /t\('signInForCodes'/)
  assert.match(tsx, /showCodes \?/)
  const returnTo = load('src/lib/auth/return-to.ts')
  assert.equal(returnTo.safeAuthReturnTo('/'), '/')
  for (const value of ['//', '//attacker.test', '/\\attacker.test', '/?x=1', '/#a']) assert.equal(returnTo.safeAuthReturnTo(value), '/dashboard', value)
  assert.equal(returnTo.authReturnHref('/sign-up', '/'), '/sign-up?returnTo=%2F')
})

test('the campaign card stays in the page under the hero and is not a fixed overlay', () => {
  const css = fs.readFileSync('src/components/home/ProMonthOffer.module.css', 'utf8')
  const tsx = fs.readFileSync('src/components/home/ProMonthOffer.tsx', 'utf8')
  const page = fs.readFileSync('src/app/[locale]/page.tsx', 'utf8')
  assert.match(tsx, /const inline = true/)
  assert.doesNotMatch(tsx, /useMediaQuery/)
  assert.match(css, /\.notification\.inline\s*\{[^}]*position:\s*relative/)
  assert.match(css, /prefers-reduced-motion:\s*reduce/)
  assert.match(page, /<ProMonthOffer \/>/)
  assert.doesNotMatch(page, /locale === 'cs' && <ProMonthOffer/)
  assert.match(tsx, /useTranslations\('proMonthOffer'\)/)
  const notification = tsx.slice(tsx.indexOf('const notification'), tsx.indexOf('return <>'))
  assert.match(notification, /t\('title'\)/)
  assert.match(notification, /t\('text'/)
  assert.match(notification, /t\('cta'\)/)
  assert.match(notification, /aria-label=\{t\('dismiss'\)\}/)
  assert.doesNotMatch(notification, /voucherArt|offerEyebrow|availabilityTrack|<Gift/)
})

test('the homepage offer is translated in every locale and keeps codes off the public card', () => {
  const locales = ['cs', 'en', 'de', 'fr', 'es', 'it', 'pl', 'nl', 'pt', 'sk']
  const required = ['title', 'text', 'cta', 'dismiss', 'announcement']
  const keys = Object.keys(JSON.parse(fs.readFileSync('src/i18n/messages/cs.json', 'utf8')).proMonthOffer)
  for (const key of required) assert.ok(keys.includes(key), key)
  for (const locale of locales) {
    const offer = JSON.parse(fs.readFileSync(`src/i18n/messages/${locale}.json`, 'utf8')).proMonthOffer
    assert.deepEqual(Object.keys(offer), keys, locale)
    for (const key of keys) {
      assert.equal(typeof offer[key], 'string')
      assert.ok(offer[key].trim(), `${locale}.${key}`)
    }
    assert.match(offer.text, /\{price\}/)
    assert.doesNotMatch(JSON.stringify(offer), /FAKTURO-[A-Z0-9]{6}/)
  }
  assert.match(JSON.parse(fs.readFileSync('src/i18n/messages/cs.json', 'utf8')).proMonthOffer.title, /První měsíc na nás/)
  const scopes = fs.readFileSync('src/i18n/scopes.ts', 'utf8')
  assert.match(scopes, /'proMonthOffer'/)
})
