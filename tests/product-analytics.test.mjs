import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import { webcrypto } from 'node:crypto'
import ts from 'typescript'
import { blogRouteSlugs } from '../scripts/blog-route-manifest.mjs'

const compile = file => ts.transpileModule(fs.readFileSync(file, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText
const helper = compile('src/lib/analytics/product-events.ts')
const consent = compile('src/components/consent/consent.ts')
const landingModule = { exports: {} }
const csOnlyModule = { exports: {} }
vm.runInNewContext(compile('src/lib/seo/cs-only-paths.ts'), { module: csOnlyModule, exports: csOnlyModule.exports })
vm.runInNewContext(compile('src/lib/seo/landing-routes.ts'), {
  module: landingModule, exports: landingModule.exports,
  require: name => name === '@/lib/seo/cs-only-paths' || name === './cs-only-paths' ? csOnlyModule.exports : (() => { throw new Error(name) })(),
})
const storage = () => {
  const values = new Map()
  let touches = 0
  return {
    values, get touches() { return touches },
    getItem(key) { touches++; return values.get(key) ?? null },
    setItem(key, value) { touches++; values.set(key, value) },
  }
}
function browser({ granted = true, path = '/dashboard', cache = storage(), crypto = webcrypto, referrer = '', manifest = blogRouteSlugs } = {}) {
  const document = { cookie: granted ? 'fakturo_consent=granted' : '', referrer }
  const window = { location: { pathname: new URL(path, 'https://fakturo.online').pathname, href: new URL(path, 'https://fakturo.online').href }, sessionStorage: cache, crypto }
  const globals = { window, document, URL, TextEncoder, Uint8Array, process: { env: {} } }
  const consentModule = { exports: {} }
  vm.runInNewContext(consent, { ...globals, module: consentModule, exports: consentModule.exports })
  const module = { exports: {} }
  vm.runInNewContext(helper, {
    ...globals, module, exports: module.exports, __FAKTURO_BLOG_SLUGS__: manifest,
    require: name => {
      if (name === '@/components/consent/consent') return consentModule.exports
      if (name === '@/lib/seo/landing-routes') return landingModule.exports
      throw new Error(`Unexpected client dependency: ${name}`)
    },
  })
  return { api: module.exports, document, window, cache, events: () => Array.from(window.dataLayer ?? [], row => JSON.parse(JSON.stringify(Array.from(row)))).filter(row => row[0] === 'event') }
}

test('No analytics activity or dedupe storage is created before consent or after denial', async () => {
  const b = browser({ granted: false })
  assert.equal(b.api.trackProductEvent('generator_started', { locale: 'cs' }), false)
  assert.equal(await b.api.trackSignUpCompleted('verified-clerk-user', { method: 'email' }), false)
  assert.equal(b.window.dataLayer, undefined)
  assert.equal(b.cache.touches, 0)
  b.document.cookie = 'fakturo_consent=denied'
  assert.equal(b.api.trackAnalyticsPageView(), false)
  assert.equal(b.window.dataLayer, undefined)
  b.document.cookie = 'fakturo_consent=granted-invalid'
  assert.equal(b.api.trackAnalyticsPageView(), false)
})

test('Only bounded known event names and properties reach Google; private business data is dropped', () => {
  const b = browser({ path: '/en/clients/Acme%20Ltd' })
  assert.equal(b.api.trackProductEvent('invoice_saved', {
    source: 'invoice_form', status: 'draft', locale: 'en', invoice_type: 'faktura', action: 'create',
    customer_name: 'Private Customer', invoice_id: 'secret-id', total: 12345,
    description: 'Private service', page_location: 'https://example.com/?token=secret',
  }), true)
  const event = b.events()[0]
  assert.equal(event[1], 'invoice_saved')
  assert.deepEqual(event[2], {
    locale: 'en', source: 'invoice_form', invoice_type: 'faktura', status: 'draft', action: 'create',
    page_location: 'https://fakturo.online/en/clients/[client]', page_referrer: '', page_title: 'Fakturo', send_to: 'G-9EVBD9KGW0',
  })
  b.api.trackProductEvent('generator_started', { locale: 'private@example.com', source: 'secret', total: 1 })
  assert.equal(b.api.trackProductEvent('private-account-name', {}), false)
  assert(!JSON.stringify(b.window.dataLayer).includes('Private Customer'))
  assert(!JSON.stringify(b.window.dataLayer).includes('private@example.com'))
  const config = Array.from(b.window.dataLayer[2])[2]
  assert.equal(config.send_page_view, false)
  assert.equal(config.allow_google_signals, false)
})

test('Routes never expose query tokens, customer names, document IDs or shared document/accountant links', () => {
  const { api } = browser()
  for (const path of ['/f/secret', '/ucetni/secret', '/en/f/secret', '/de/ucetni/secret', '/f', '/pt/ucetni', '/en/%66/secret', '/ucetni%2Fsecret']) {
    assert.equal(api.analyticsPath(path), null)
    const b = browser({ path })
    assert.equal(b.api.trackProductEvent('invoice_saved'), false)
    assert.equal(b.window.dataLayer, undefined)
  }
  assert.equal(api.analyticsPath('https://fakturo.online/invoices/private-id?token=secret#mail'), '/invoices/[invoice]')
  assert.equal(api.analyticsPath('/clients/Private%20Customer'), '/clients/[client]')
  assert.equal(api.analyticsPath('/sign-in/sso-callback?code=oauth-secret'), '/sign-in')
  assert.equal(api.analyticsPath('/unrecognized-customer-secret'), '/[page]')
  assert.equal(api.analyticsPath('/en/blog/fakturace'), '/en/blog/[article]')
})

test('Published SEO pages stay distinguishable while arbitrary suffixes and query data remain redacted', () => {
  const { api } = browser()
  for (const slug of blogRouteSlugs) {
    for (const prefix of ['', '/cs']) {
      assert.equal(api.analyticsPath(`${prefix}/blog/${slug}?email=private@example.com#secret`), `${prefix}/blog/${slug}`)
      assert.equal(api.analyticsPath(`${prefix}/blog/${slug}/customer-id`), `${prefix}/blog/[article]`)
    }
  }
  for (const slug of landingModule.exports.LANDING_SLUGS) {
    for (const prefix of ['', '/en']) {
      assert.equal(api.analyticsPath(`${prefix}/${slug}?invoice=private-id`), `${prefix}/${slug}`)
      assert.equal(api.analyticsPath(`${prefix}/${slug}/private-id`), `${prefix}/[page]`)
    }
  }
  assert.equal(api.analyticsPath('/blog/private-customer'), '/blog/[article]')
  assert.equal(api.analyticsPath('/blog/vzor-faktury%2Fprivate-id'), '/blog/[article]')
  assert.equal(browser({ manifest: [] }).api.analyticsPath('/blog/vzor-faktury'), '/blog/[article]')
  const b = browser({ path: '/faktura-online-zdarma?email=private@example.com' })
  assert.equal(b.api.trackMarketingCta('generator', 'landing', { locale: 'cs' }), true)
  assert.equal(b.events()[0][2].page_location, 'https://fakturo.online/faktura-online-zdarma')
  assert(!JSON.stringify(b.window.dataLayer).includes('private@example.com'))
})

test('Registration is deduplicated across concurrent calls and reloads without persisting or sending the account ID', async () => {
  const cache = storage()
  const b = browser({ cache })
  const user = 'user_verified_secret_account_identifier'
  await Promise.all([b.api.trackSignUpCompleted(user, { method: 'email' }), b.api.trackSignUpCompleted(user, { method: 'email' })])
  assert.equal(b.events().length, 1)
  assert.equal(await b.api.trackSignUpCompleted(user, { method: 'email' }), false)
  const markers = [...cache.values.keys()].filter(key => key.startsWith('fakturo:analytics:signup:'))
  assert.equal(markers.length, 1)
  assert.match(markers[0], /^fakturo:analytics:signup:[a-f0-9]{64}$/)
  assert(!JSON.stringify([...cache.values]).includes(user))
  assert(!JSON.stringify(b.window.dataLayer).includes(user))
  const reloaded = browser({ cache })
  assert.equal(await reloaded.api.trackSignUpCompleted(user, { method: 'google' }), false)
  assert.equal(reloaded.events().length, 0)
})

test('Revoking consent during registration hashing prevents the queued event and storage writes', async () => {
  let finish
  const crypto = { subtle: { digest: () => new Promise(resolve => { finish = resolve }) } }
  const b = browser({ crypto })
  const pending = b.api.trackSignUpCompleted('verified-account', { method: 'email' })
  b.document.cookie = 'fakturo_consent=denied'
  finish(new Uint8Array(32).buffer)
  assert.equal(await pending, false)
  assert.equal(b.cache.touches, 0)
  assert.equal(b.window.dataLayer, undefined)
})

test('Unavailable storage or a blocked analytics transport never breaks business flows', async () => {
  const b = browser({ cache: { getItem() { throw Error('blocked') }, setItem() { throw Error('blocked') } } })
  assert.equal(await b.api.trackSignUpCompleted('verified-account', { method: 'email' }), true)
  assert.equal(await b.api.trackSignUpCompleted('verified-account', { method: 'email' }), false)
  b.window.gtag = () => { throw Error('blocked analytics') }
  assert.equal(b.api.trackProductEvent('invoice_saved'), false)
  assert.equal(b.api.trackAnalyticsPageView(), false)
  assert.equal(await b.api.trackSignUpCompleted('another-verified-account'), false)
})

test('Acquisition keeps useful fixed source/channel labels without arbitrary UTM values, referrer URLs or OAuth attribution', () => {
  const { classifyAcquisition } = browser().api
  const classify = (...args) => JSON.parse(JSON.stringify(classifyAcquisition(...args)))
  assert.deepEqual(classify('/?utm_source=google&utm_medium=cpc&utm_campaign=customer-secret', ''), { source: 'google', medium: 'cpc' })
  assert.deepEqual(classify('/', 'https://search.seznam.cz/?q=private-invoice'), { source: 'seznam', medium: 'organic' })
  assert.deepEqual(classify('/?utm_source=private@example.com&utm_medium=invoice-secret', 'https://unknown-private-domain.com/customer-id'), { source: 'referral', medium: 'referral' })
  assert.deepEqual(classify('/', 'https://accounts.google.com/oauth?code=secret'), { source: 'direct', medium: '(none)' })
  assert.deepEqual(classify('/', 'https://tenant.clerk.accounts.dev/callback?token=secret'), { source: 'direct', medium: '(none)' })
  assert.deepEqual(classify('/?utm_source=instagram&utm_medium=private-id', ''), { source: 'instagram', medium: 'social' })
})

test('Consenting acquisition survives a Google OAuth full redirect as enums only; denied visits persist nothing', () => {
  const cache = storage()
  const landing = browser({ path: '/?utm_source=newsletter&utm_medium=email&utm_campaign=private-client', cache })
  landing.api.trackProductEvent('generator_started')
  const config = Array.from(landing.window.dataLayer[2])[2]
  assert.equal(config.campaign_source, 'newsletter')
  assert.equal(config.campaign_medium, 'email')
  assert.deepEqual(JSON.parse(cache.values.get('fakturo:analytics:acquisition:v1')), { source: 'newsletter', medium: 'email' })
  const callback = browser({ path: '/sign-in/sso-callback?code=oauth-secret', referrer: 'https://accounts.google.com/', cache })
  callback.api.trackAnalyticsPageView()
  assert.equal(Array.from(callback.window.dataLayer[2])[2].campaign_source, 'newsletter')
  assert(!JSON.stringify([...cache.values]).includes('private-client'))
  assert(!JSON.stringify(callback.window.dataLayer).includes('oauth-secret'))
  const denied = browser({ granted: false, referrer: 'https://google.com/search?q=secret' })
  denied.api.trackProductEvent('generator_started')
  assert.equal(denied.cache.touches, 0)
})

test('AI referrals retain only known provider labels and reject lookalike hostnames', () => {
  for (const [host, source] of [
    ['chatgpt.com', 'chatgpt'], ['chat.openai.com', 'chatgpt'],
    ['www.perplexity.ai', 'perplexity'], ['claude.ai', 'claude'],
    ['gemini.google.com', 'gemini'], ['copilot.microsoft.com', 'copilot'],
  ]) {
    const b = browser({ referrer: `https://${host}/private-conversation?token=private-token` })
    assert.equal(b.api.trackAnalyticsPageView(), true)
    const config = Array.from(b.window.dataLayer[2])[2]
    assert.equal(config.campaign_source, source)
    assert.equal(config.campaign_medium, 'ai')
    assert(!JSON.stringify(b.window.dataLayer).includes('private-conversation'))
    assert(!JSON.stringify([...b.cache.values]).includes('private-token'))
  }
  const { classifyAcquisition } = browser().api
  for (const host of ['evilchatgpt.com', 'chatgpt.com.example.com', 'claude.ai.example.com']) {
    assert.equal(classifyAcquisition('/', `https://${host}/`).source, 'referral')
  }
})

test('Marketing and checkout intent respect consent, bound properties and never record a purchase', () => {
  const denied = browser({ granted: false })
  assert.equal(denied.api.trackMarketingCta('generator', 'hero'), false)
  assert.equal(denied.api.trackCheckoutStarted({ plan: 'start', billing: 'monthly' }), false)
  assert.equal(denied.cache.touches, 0)
  assert.equal(denied.window.dataLayer, undefined)

  const b = browser({ path: '/checkout?token=private-token' })
  assert.equal(b.api.trackMarketingCta('private-client', 'hero'), false)
  assert.equal(b.api.trackMarketingCta('generator', 'private-client'), false)
  assert.equal(b.api.trackCheckoutStarted({ plan: 'free', billing: 'monthly' }), false)
  assert.equal(b.api.trackCheckoutStarted({ plan: 'pro', billing: 'private-client' }), false)
  assert.equal(b.window.dataLayer, undefined)
  assert.equal(b.api.trackMarketingCta('checkout', 'pricing', { locale: 'cs', plan: 'start', billing: 'annual', customer: 'private-client' }), true)
  assert.equal(b.api.trackCheckoutStarted({ locale: 'cs', plan: 'start', billing: 'annual', amount: 'private-amount' }), true)
  assert.deepEqual(b.events().map(event => event[1]), ['marketing_cta_clicked', 'checkout_requested'])
  assert.equal(b.events()[1][2].source, 'billing')
  assert.equal(b.events()[1][2].page_location, 'https://fakturo.online/checkout')
  assert.doesNotMatch(JSON.stringify(b.window.dataLayer), /private-client|private-token|private-amount|purchase/)
})
