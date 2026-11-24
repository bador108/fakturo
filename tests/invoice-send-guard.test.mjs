import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { createRequire } from 'node:module'
import ts from 'typescript'

const require = createRequire(import.meta.url)
function load(file, mocks = {}) {
  const filename = path.resolve(file)
  const module = { exports: {} }
  const source = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText
  vm.runInNewContext(source, {
    module, exports: module.exports, URL, Request, Response, Buffer, console, process,
    require: name => Object.hasOwn(mocks, name) ? mocks[name] : require(name),
  }, { filename })
  return module.exports
}

// In-memory stand-in for the database-backed fixed-window limiter.
function memoryLimiter({ fail = false } = {}) {
  const hits = new Map()
  const calls = []
  const checkRateLimit = async (bucket, key, max, minutes) => {
    calls.push({ bucket, key, max, minutes })
    if (fail) return false
    const id = `${bucket}|${key}`
    const used = (hits.get(id) ?? 0) + 1
    hits.set(id, used)
    return used <= max
  }
  return { checkRateLimit, calls }
}

function guardWith(limiter) {
  return load('src/lib/invoiceSendGuard.ts', { '@/lib/rateLimit': { checkRateLimit: limiter.checkRateLimit } })
}

function routeFixture({ userId = 'user_owner', plan = 'free', limiter = memoryLimiter(), owner = 'user_owner' } = {}) {
  const sent = []
  const updates = []
  const invoice = { id: 'inv_1', user_id: owner, client_email: null, invoice_items: [], import_source: null }
  const db = {
    from(table) {
      const filters = {}
      const chain = {
        select() { return chain },
        eq(column, value) { filters[column] = value; return chain },
        update(row) { updates.push({ table, row }); return chain },
        single: async () => {
          if (table === 'users') return { data: { plan, email: 'owner@example.test' }, error: null }
          if (table === 'invoices') return filters.user_id === invoice.user_id && filters.id === invoice.id ? { data: invoice, error: null } : { data: null, error: { message: 'none' } }
          throw new Error(table)
        },
        then: resolve => resolve({ error: null }),
      }
      return chain
    },
  }
  const route = load('src/app/api/invoices/[id]/send/route.ts', {
    '@clerk/nextjs/server': { auth: async () => ({ userId }) },
    '@/lib/runtime-log': { logRuntimeError() {} },
    'next/server': { NextResponse: { json: (body, init) => Response.json(body, init) } },
    '@/lib/supabase': { createServiceClient: () => db },
    '@/lib/pdfBrowser': { renderPdfFromHtml: async () => new Uint8Array([1]) },
    '@/lib/emailTemplate': { renderBrandedEmail: () => '<p>mail</p>' },
    '@/lib/invoiceRender': { prepareInvoiceDocument: async () => ({ html: '', ctx: {}, fileName: 'f.pdf' }), invoiceEmail: () => ({ subject: 'Faktura', bodyHtml: '' }) },
    '@/lib/userCountry': { getUserRegion: async () => ({ locale: 'cs' }) },
    '@/lib/apiLocale': { apiT: async () => key => key },
    resend: { Resend: function Resend() { return { emails: { send: async message => { sent.push(message); return { error: null } } } } } },
    '@/lib/invoiceSendGuard': guardWith(limiter),
    '@/lib/stripe': { getEffectivePlan: value => value },
    '@/lib/plan': { isPaid: value => value === 'start' || value === 'pro' },
  })
  const send = (body, id = 'inv_1') => route.POST(new Request(`https://fakturo.online/api/invoices/${id}/send`, { method: 'POST', body: JSON.stringify(body) }), { params: Promise.resolve({ id }) })
  return { send, sent, updates, limiter }
}

test('Exactly one valid recipient address is accepted', () => {
  const guard = guardWith(memoryLimiter())
  assert.equal(guard.parseRecipientEmail('  klient@firma.cz '), 'klient@firma.cz')
  for (const value of [
    undefined, null, '', 42, {}, ['a@b.cz', 'c@d.cz'], 'a@b.cz,c@d.cz', 'a@b.cz; c@d.cz', 'a@b.cz c@d.cz',
    'Name <a@b.cz>', 'no-at-sign', 'a@b', '@b.cz', 'a@@b.cz', `${'a'.repeat(250)}@b.cz`, 'a@b.cz\nBcc: x@y.cz',
  ]) assert.equal(guard.parseRecipientEmail(value), null, JSON.stringify(value))
})

test('A legitimate send still works and goes to exactly the one address', async () => {
  const f = routeFixture()
  const response = await f.send({ email: 'klient@firma.cz' })
  assert.equal(response.status, 200)
  assert.equal(f.sent.length, 1)
  assert.equal(f.sent[0].to, 'klient@firma.cz')
  assert.equal(f.sent[0].from, 'Fakturo <info@fakturo.online>')
})

test('Recipient lists, arrays and malformed addresses are refused before anything is sent', async () => {
  for (const email of [['a@b.cz', 'c@d.cz'], 'a@b.cz, c@d.cz', 'a@b.cz;c@d.cz', 'not-an-email']) {
    const f = routeFixture()
    const response = await f.send({ email })
    assert.equal(response.status, 400, JSON.stringify(email))
    assert.equal((await response.json()).error, 'emailInvalid')
    assert.equal(f.sent.length, 0)
    assert.equal(f.limiter.calls.length, 0)
  }
  const missing = routeFixture()
  assert.equal((await missing.send({})).status, 400)
  assert.equal(missing.sent.length, 0)
})

test('Only the signed-in owner of the invoice can send it, and others do not consume any quota', async () => {
  const stranger = routeFixture({ userId: 'user_other' })
  const response = await stranger.send({ email: 'klient@firma.cz' })
  assert.equal(response.status, 404)
  assert.equal(stranger.sent.length, 0)
  assert.equal(stranger.limiter.calls.length, 0)
  const anonymous = routeFixture({ userId: null })
  assert.equal((await anonymous.send({ email: 'klient@firma.cz' })).status, 401)
  assert.equal(anonymous.sent.length, 0)
})

test('Repeated sends to one recipient are capped per hour', async () => {
  const f = routeFixture()
  const statuses = []
  for (let i = 0; i < 7; i++) statuses.push((await f.send({ email: 'klient@firma.cz' })).status)
  assert.deepEqual(statuses, [200, 200, 200, 200, 200, 429, 429])
  assert.equal(f.sent.length, 5)
  const limited = await f.send({ email: 'Klient@Firma.cz' })
  assert.equal(limited.status, 429, 'case variants of the same address share the limit')
  assert.equal((await limited.json()).code, 'RATE_LIMITED')
})

test('One account cannot spray many recipients: hourly and daily caps by plan', async () => {
  const guard = guardWith(memoryLimiter())
  const { INVOICE_SEND_LIMITS: L } = guard
  const hourly = routeFixture({ plan: 'pro' })
  let ok = 0
  for (let i = 0; i < L.perUserHour + 3; i++) if ((await hourly.send({ email: `klient${i}@firma.cz` })).status === 200) ok++
  assert.equal(ok, L.perUserHour)

  const limiter = memoryLimiter()
  const g = guardWith(limiter)
  // The daily bucket uses the plan-specific maximum and a 24-hour window.
  await g.consumeInvoiceSendLimits('user_free', 'a@b.cz', false, limiter.checkRateLimit)
  await g.consumeInvoiceSendLimits('user_paid', 'a@b.cz', true, limiter.checkRateLimit)
  const daily = limiter.calls.filter(call => call.bucket === 'invoice_send_user_day')
  assert.deepEqual(daily.map(call => [call.key, call.max, call.minutes]), [['user_free', L.perUserDayFree, 1440], ['user_paid', L.perUserDayPaid, 1440]])
  const shared = limiter.calls.filter(call => call.bucket === 'invoice_send_recipient_day')
  assert.ok(shared.every(call => call.key === 'a@b.cz' && call.max === L.perRecipientDayAllAccounts))
  assert.ok(L.perUserDayFree < L.perUserDayPaid)
})

test('A limiter failure blocks sending instead of letting mail through', async () => {
  const f = routeFixture({ limiter: memoryLimiter({ fail: true }) })
  assert.equal((await f.send({ email: 'klient@firma.cz' })).status, 429)
  assert.equal(f.sent.length, 0)
})

test('Limit and validation messages exist in every language', () => {
  for (const locale of ['cs', 'en', 'de', 'fr', 'es', 'it', 'pl', 'nl', 'pt', 'sk']) {
    const api = JSON.parse(fs.readFileSync(`src/i18n/messages/${locale}.json`, 'utf8')).api
    for (const key of ['emailInvalid', 'sendLimit']) assert.ok(typeof api[key] === 'string' && api[key].trim(), `${locale}.${key}`)
  }
})
