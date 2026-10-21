import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import { createRequire } from 'node:module'
import ts from 'typescript'

const require = createRequire(import.meta.url)
const env = { STRIPE_SECRET_KEY: 'fixture-key', STRIPE_WEBHOOK_SECRET: 'fixture-secret', STRIPE_START_MONTHLY_PRICE_ID: 'price_start', STRIPE_PRO_MONTHLY_PRICE_ID: 'price_pro', NEXT_PUBLIC_APP_URL: 'https://example.test' }
function compile(file, mocks) {
  const module = { exports: {} }
  const source = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText
  vm.runInNewContext(source, { module, exports: module.exports, require: name => name === '@/lib/runtime-log' ? { logRuntimeError() {} } : name in mocks ? mocks[name] : name.startsWith('node:') ? require(name) : (() => { throw Error(`Unexpected dependency ${name}`) })(), process: { env }, console: { error() {} }, Request, Response, URL, Buffer, AbortSignal })
  return module.exports
}
const next = { NextResponse: { json: (body, init) => Response.json(body, init) } }
const clone = value => JSON.parse(JSON.stringify(value))
function checkoutFixture() {
  let row = null, locked = false, sequence = 0, ambiguous = false, hideSessions = false
  const calls = [], subscriptions = [], sessions = new Map(), keys = new Map()
  const db = {
    async rpc(name, input) {
      if (name === 'claim_billing_checkout') {
        if (locked) return { data: { status: 'busy' } }
        locked = true
        row ??= { attempt_id: `attempt-${++sequence}`, parameters: clone(input.p_parameters), stripe_session_id: null }
        return { data: { ...clone(row), status: 'claimed', lease_token: 'fixture-lease' } }
      }
      if (name === 'rotate_billing_checkout') { row = { attempt_id: `attempt-${++sequence}`, parameters: clone(input.p_parameters), stripe_session_id: null }; return { data: clone(row) } }
      if (name === 'release_billing_checkout') { locked = false; return { error: null } }
      throw Error(name)
    },
    from(table) {
      assert.equal(table, 'billing_checkout_attempts')
      return { update(value) { row.stripe_session_id = value.stripe_session_id; return this }, eq() { return this }, select() { return this }, single: async () => ({ data: { user_id: 'user_test' }, error: null }) }
    },
  }
  const sdk = {
    subscriptions: { list: () => ({ async *[Symbol.asyncIterator]() { yield* subscriptions } }), retrieve: async id => { const subscription = subscriptions.find(item => item.id === id); if (!subscription) throw Error('Unknown subscription'); return subscription } },
    billingPortal: { sessions: { create: async () => ({ url: 'https://portal.example.test' }) } },
    checkout: { sessions: {
      list: () => ({ async *[Symbol.asyncIterator]() { if (!hideSessions) yield* [...sessions.values()].map(clone) } }),
      create: async (parameters, options) => {
        calls.push({ parameters: clone(parameters), key: options.idempotencyKey })
        if (keys.has(options.idempotencyKey)) return clone(keys.get(options.idempotencyKey))
        const session = { id: `cs_${keys.size + 1}`, mode: 'subscription', metadata: clone(parameters.metadata), subscription: null, status: 'open', url: `https://checkout.example.test/${keys.size + 1}` }
        keys.set(options.idempotencyKey, session); sessions.set(session.id, session)
        if (ambiguous) { ambiguous = false; throw Error('Timeout after Stripe accepted request') }
        return clone(session)
      },
      retrieve: async id => clone(sessions.get(id)),
      expire: async id => { sessions.get(id).status = 'expired'; return clone(sessions.get(id)) },
    } },
  }
  const lib = compile('src/lib/stripe.ts', { stripe: function Stripe() { return sdk }, '@/lib/supabase': { createServiceClient: () => db } })
  return { lib, calls, subscriptions, sessions, setAmbiguous: () => { ambiguous = true }, hideSessions: () => { hideSessions = true } }
}
const checkout = { customerId: 'cus_test', userId: 'user_test', plan: 'start', billing: 'monthly', cancelUrl: 'https://example.test/settings' }

test('existing active/past-due subscription opens the portal without a new subscription Checkout', async () => {
  for (const status of ['active', 'trialing', 'past_due', 'unpaid', 'incomplete', 'paused']) {
    const f = checkoutFixture(); f.subscriptions.push({ status })
    assert.equal(await f.lib.createSubscriptionCheckout(checkout), 'https://portal.example.test')
    assert.equal(f.calls.length, 0)
  }
})

test('parallel first checkouts share a durable claim; repeated requests reuse their open session', async () => {
  const f = checkoutFixture()
  const results = await Promise.allSettled([f.lib.createSubscriptionCheckout(checkout), f.lib.createSubscriptionCheckout(checkout)])
  assert.equal(results.filter(result => result.status === 'fulfilled').length, 1)
  assert.match(results.find(result => result.status === 'rejected').reason.message, /CHECKOUT_BUSY/)
  assert.equal(await f.lib.createSubscriptionCheckout(checkout), 'https://checkout.example.test/1')
  assert.equal(f.calls.length, 1)
})

test('ambiguous Stripe POST retries use the original key and byte-equivalent parameters', async () => {
  const f = checkoutFixture(); f.setAmbiguous()
  await assert.rejects(f.lib.createSubscriptionCheckout(checkout), /Timeout/)
  f.hideSessions()
  assert.equal(await f.lib.createSubscriptionCheckout(checkout), 'https://checkout.example.test/1')
  assert.equal(f.calls.length, 2)
  assert.deepEqual(f.calls[0], f.calls[1])
  assert.equal(f.sessions.size, 1)
})

test('switching an unpaid checkout choice expires the previous session before creating another', async () => {
  const f = checkoutFixture()
  await f.lib.createSubscriptionCheckout(checkout)
  await f.lib.createSubscriptionCheckout({ ...checkout, plan: 'pro' })
  assert.equal(f.sessions.get('cs_1').status, 'expired')
  assert.equal(f.sessions.get('cs_2').status, 'open')
  assert.equal(f.calls[1].parameters.line_items[0].price, 'price_pro')
})

test('legacy unpaid checkout tabs expire before issuing a new checkout or entering the billing portal', async () => {
  for (const active of [true, false]) {
    const f = checkoutFixture()
    f.sessions.set('cs_legacy', { id: 'cs_legacy', mode: 'subscription', metadata: { userId: 'user_test' }, status: 'open' })
    if (active) f.subscriptions.push({ id: 'sub_active', status: 'active' })
    await f.lib.createSubscriptionCheckout(checkout)
    assert.equal(f.sessions.get('cs_legacy').status, 'expired')
    assert.equal(f.calls.length, active ? 0 : 1)
  }
})

test('a completed checkout with a subsequently cancelled subscription permits a new subscription', async () => {
  const f = checkoutFixture()
  await f.lib.createSubscriptionCheckout(checkout)
  Object.assign(f.sessions.get('cs_1'), { status: 'complete', subscription: 'sub_cancelled' })
  f.subscriptions.push({ id: 'sub_cancelled', status: 'canceled' })
  assert.equal(await f.lib.createSubscriptionCheckout(checkout), 'https://checkout.example.test/2')
  assert.equal(f.calls.length, 2)
})

test('an accepted checkout with a not-yet-listed active subscription never creates another checkout', async () => {
  const f = checkoutFixture()
  await f.lib.createSubscriptionCheckout(checkout)
  Object.assign(f.sessions.get('cs_1'), { status: 'complete', subscription: { id: 'sub_active', status: 'active' } })
  assert.equal(await f.lib.createSubscriptionCheckout(checkout), 'https://portal.example.test')
  assert.equal(f.calls.length, 1)
})

test('a recovered Stripe session avoids a second create call after the original response was lost', async () => {
  const f = checkoutFixture(); f.setAmbiguous()
  await assert.rejects(f.lib.createSubscriptionCheckout(checkout), /Timeout/)
  assert.equal(await f.lib.createSubscriptionCheckout(checkout), 'https://checkout.example.test/1')
  assert.equal(f.calls.length, 1)
})

function webhookFixture() {
  let completed = false, failWrite = false, status = 'claimed'
  const stored = [], subscriptions = [{ id: 'sub_current', status: 'active', items: { data: [{ price: { id: 'price_start' } }] } }]
  let event = { id: 'evt_fixture', type: 'customer.subscription.updated', data: { object: { customer: 'cus_test', status: 'canceled', items: { data: [{ price: { id: 'price_pro' } }] } } } }
  const db = { async rpc(name, input) {
    if (name === 'claim_billing_webhook') return { data: { status: completed ? 'duplicate' : status, lease_token: 'fixture-lease', email: 'user@example.test' } }
    if (name === 'complete_billing_webhook') {
      if (failWrite) return { error: { code: 'XX000' } }
      completed = true; stored.push(input); return { data: true }
    }
    if (name === 'release_billing_webhook') return { error: null }
    throw Error(name)
  } }
  const route = compile('src/app/api/stripe/webhook/route.ts', { 'next/server': next, '@/lib/supabase': { createServiceClient: () => db }, '@/lib/stripe': {
    stripe: { webhooks: { constructEvent: () => event }, subscriptions: { list: () => ({ async *[Symbol.asyncIterator]() { yield* subscriptions } }) } },
    isProOverride: () => false, planFromPriceId: id => id === 'price_start' ? 'start' : id === 'price_pro' ? 'pro' : null,
  } })
  return { route, subscriptions, stored, failWrite: () => { failWrite = true }, busy: () => { status = 'busy' }, changeEvent: value => { event = value } }
}
const webhookRequest = () => new Request('https://example.test/api/stripe/webhook', { method: 'POST', body: 'fixture', headers: { 'stripe-signature': 'fixture' } })

test('webhook DB failure is not acknowledged; a busy shared lease asks Stripe to retry', async () => {
  const f = webhookFixture(); f.failWrite()
  assert.equal((await f.route.POST(webhookRequest())).status, 503)
  const busy = webhookFixture(); busy.busy()
  assert.equal((await busy.route.POST(webhookRequest())).status, 503)
})

test('out-of-order historical webhook uses current Stripe state and an acknowledged replay does not write twice', async () => {
  const f = webhookFixture()
  assert.equal((await f.route.POST(webhookRequest())).status, 200)
  assert.equal(f.stored[0].p_plan, 'start')
  assert.equal(f.stored[0].p_subscription_id, 'sub_current')
  assert.equal((await f.route.POST(webhookRequest())).status, 200)
  assert.equal(f.stored.length, 1)
})

function reminderFixture() {
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  const invoice = { id: 'inv_test', user_id: 'user_test', invoice_number: 'fixture', client_email: 'client@example.test', due_date: tomorrow, total: 121, currency: 'CZK', sender_name: 'Fixture' }
  const user = { id: 'user_test', plan: 'pro', email: 'owner@example.test', reminder_days: [1], locale: 'cs', country: 'CZ' }
  let job = null, leased = false, delivered = false, failFinish = false, providerError = false
  const sends = [], completed = []
  const db = {
    from(table) {
      const rows = table === 'invoices' ? [invoice] : table === 'users' ? [user] : table === 'invoice_reminder_outbox' ? job && !delivered ? [{ id: job.id, invoice_id: invoice.id }] : [] : []
      return { select() { return this }, eq() { return this }, in() { return this }, lte() { return this }, order() { return this }, limit() { return this }, single: async () => ({ data: clone(user), error: null }), then(resolve) { return Promise.resolve({ data: clone(rows), error: null }).then(resolve) } }
    },
    async rpc(name, input) {
      if (name === 'enqueue_invoice_reminder') { job ??= { id: 'job_test', user_id: 'user_test', payload: clone(input.p_payload) }; return { error: null } }
      if (name === 'claim_invoice_reminder') { if (leased || delivered) return { data: null }; leased = true; return { data: clone(job) } }
      if (name === 'finish_invoice_reminder') {
        if (failFinish) return { error: { code: 'XX000' } }
        completed.push(input); leased = false; delivered = input.p_outcome === 'sent'; return { data: true }
      }
      throw Error(name)
    },
  }
  const route = compile('src/lib/reminders.ts', { 'next-intl/server': { getTranslations: async () => () => 'Fixture copy' }, '@/lib/supabase': { createServiceClient: () => db }, '@/lib/countries': { isLocale: () => true, getCountry: () => ({ formatLocale: 'cs-CZ' }) }, '@/lib/stripe': { getEffectivePlan: value => value }, '@/lib/plan': { isPro: value => value === 'pro' }, '@/lib/utils': { escapeHtml: String, formatCurrency: String, formatDate: String }, '@/lib/emailTemplate': { renderBrandedEmail: () => '<p>Fixture email</p>' }, '@/lib/reminderConfig': { DEFAULT_REMINDER_DAYS: [1], DEFAULT_REMINDER_TONE: 'vecny', isReminderTone: () => true, buildReminder: () => ({ subject: 'Fixture', greeting: 'Fixture', text: 'Fixture' }) }, resend: { Resend: function Resend() { return { emails: { send: async (payload, options) => { sends.push(clone({ payload, options })); return providerError ? { error: { name: 'timeout' } } : { data: { id: 'email_test' } } } } } } } })
  return { route, sends, completed, failFinish: () => { failFinish = true }, providerError: () => { providerError = true }, recover: () => { failFinish = false; providerError = false; leased = false } }
}

test('concurrent reminder invocations send only after a shared claim and persist delivery once', async () => {
  const f = reminderFixture()
  const results = await Promise.all([f.route.runReminders(), f.route.runReminders()])
  assert.equal(f.sends.length, 1)
  assert.equal(results.reduce((sum, item) => sum + item.sent, 0), 1)
  assert.equal(f.completed[0].p_outcome, 'sent')
  assert.equal(f.sends[0].options.idempotencyKey, 'invoice-reminder/job_test')
})

test('provider failure remains retryable; ambiguous delivery reuses frozen payload and provider key', async () => {
  const failure = reminderFixture(); failure.providerError()
  assert.equal((await failure.route.runReminders()).sent, 0)
  assert.equal(failure.completed[0].p_outcome, 'retry')
  const f = reminderFixture(); f.failFinish()
  await assert.rejects(f.route.runReminders(), /REMINDERS_DATABASE_UNAVAILABLE/)
  f.recover()
  await f.route.runReminders()
  assert.deepEqual(f.sends[0], f.sends[1])
})
