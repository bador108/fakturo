import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import { createRequire } from 'node:module'
import ts from 'typescript'
import { assistantRuntime } from '../scripts/faktik-runtime.mjs'

const require = createRequire(import.meta.url)
const runtime = assistantRuntime()
after(() => runtime.cleanup())
const { resolveInvoiceCustomer, invoiceSender } = runtime.load('assistant/invoice-context.js')
const { prepareTask, claimTask } = runtime.load('assistant/task-server.js')
const { verifyTask } = runtime.load('assistant/task-token.js')
const { answerAssistant, parseAssistantRequest } = runtime.load('assistant/service.js')
const { invoiceCopy } = runtime.load('assistant/invoice-copy.js')
const { progressQuestion } = runtime.load('assistant/progress-copy.js')
const { appLink } = runtime.load('assistant/tasks.js')
const owner = 'account-a', other = 'account-b'
const clientId = '11111111-1111-4111-8111-111111111111'
const otherClientId = '22222222-2222-4222-8222-222222222222'
const profileId = '33333333-3333-4333-8333-333333333333'
const secret = 'invoice-workflow-test-signing-secret-32-characters'
const contact = (user_id = owner, extra = {}) => ({ id: clientId, user_id, name: 'ABC s.r.o.', ico: '12345678', dic: '', address: 'Vlastní 10', city: 'Praha', zip: '11000', country: 'CZ', email: '', ...extra })
const sender = (extra = {}) => ({ id: profileId, user_id: owner, name: 'Moje firma', address: 'Dodavatelská 1', city: 'Brno', zip: '60200', country: 'CZ', ico: '87654321', dic: '', bank_account: '123456/0100', iban: 'CZ6508000000192000145399', email: 'supplier@example.test', is_default: true, ...extra })
const draft = (extra = {}) => ({ client_name: 'ABC s.r.o.', currency: 'CZK', vat_payer: false, items: [{ description: 'Konzultace', quantity: 2, unit: 'h', unit_price: 2500, vat_rate: 0 }], ...extra })
const noCall = () => { throw new Error('Unexpected external operation') }

function database(rows = {}, { failTable = null } = {}) {
  const calls = [], claims = new Set()
  const db = { async rpc(name, args) {
    assert.equal(name, 'save_invoice_atomic')
    calls.push(['invoices', 'atomic', args])
    const data = { id: 'saved-invoices-0', ...args.p_header, user_id: args.p_user_id }
    rows.invoices ??= []; rows.invoices.push(data)
    rows.invoice_items = args.p_items.map(item => ({ ...item, invoice_id: data.id }))
    return { data, error: null }
  }, from(table) {
    const filters = [], orders = []
    let limit = Infinity, inserted
    const query = {
      select(...args) { calls.push([table, 'select', ...args]); return query },
      eq(key, value) { calls.push([table, 'eq', key, value]); filters.push(row => row[key] === value); return query },
      is(key, value) { calls.push([table, 'is', key, value]); filters.push(row => (row[key] ?? null) === value); return query },
      ilike(key, pattern) { calls.push([table, 'ilike', key, pattern]); filters.push(row => String(row[key]).toLowerCase().includes(pattern.slice(1, -1).toLowerCase())); return query },
      order(key, options = {}) { calls.push([table, 'order', key, options]); orders.push([key, options.ascending !== false]); return query },
      limit(value) { calls.push([table, 'limit', value]); limit = value; return query },
      insert(value) { calls.push([table, 'insert', value]); inserted = value; return query },
      async maybeSingle() { const result = execute(); return { ...result, data: result.data?.[0] ?? null } },
      async single() { const result = execute(); return { ...result, data: result.data?.[0] ?? null } },
      then(resolve, reject) { return Promise.resolve(execute()).then(resolve, reject) },
    }
    function execute() {
      if (table === failTable) return { data: null, error: { code: 'DATABASE_FAILURE' } }
      if (inserted) {
        if (table === 'faktik_usage') {
          const key = `${inserted.bucket}:${inserted.window_start}`
          if (claims.has(key)) return { data: null, error: { code: '23505' } }
          claims.add(key)
        }
        const values = (Array.isArray(inserted) ? inserted : [inserted]).map((value, index) => ({ id: `saved-${table}-${index}`, ...value }))
        rows[table] ??= []
        rows[table].push(...values)
        return { data: values, error: null }
      }
      const data = (rows[table] ?? []).filter(row => filters.every(filter => filter(row))).sort((a, b) => {
        for (const [key, ascending] of orders) {
          const difference = String(a[key] ?? '').localeCompare(String(b[key] ?? ''))
          if (difference) return ascending ? difference : -difference
        }
        return 0
      })
      return { data: data.slice(0, limit), count: data.length, error: null }
    }
    return query
  } }
  return { db, rows, calls, claims, getDb: async () => db, deps: { getDb: async () => db, getPlan: async () => 'free', secret } }
}

const input = text => parseAssistantRequest({ locale: 'cs', messages: [{ role: 'user', content: text }] })
function assistantDependencies(fixture, responseDraft, extra = {}) {
  return {
    config: { provider: 'nvidia', model: 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning', apiKey: 'test-only', fetcher: async () => new Response(JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify({ kind: 'prepare_invoice', answer: 'Hotovo, faktura je připravená.', draft: responseDraft }) } }] })) },
    consumeQuota: async () => true, lookupCompany: noCall, privateContext: noCall, signInMessage: 'Přihlas se.',
    getSession: async () => ({ authenticated: true, draftScope: 'account-a-scope' }),
    resolveInvoice: async value => (await resolveInvoiceCustomer(value, owner, fixture.getDb)).draft,
    prepareTask: (task, locale, messages) => prepareTask(task, owner, locale, messages, fixture.deps),
    ...extra,
  }
}

test('Invoice references resolve only within the authenticated account and replace fabricated stored contact fields', async () => {
  const fixture = database({ clients: [contact(), contact(other, { id: otherClientId, address: 'Cizí 99', city: 'Ostrava', email: 'private@example.test' })] })
  const forged = draft({ client_address: 'Vymyšlená 9', client_city: 'Vymyšlené město', client_email: 'injected@example.test', client_dic: 'CZ99999999' })
  const resolved = await resolveInvoiceCustomer(forged, owner, fixture.getDb)
  assert.equal(resolved.draft.client_id, clientId)
  assert.equal(resolved.draft.client_address, 'Vlastní 10'); assert.equal(resolved.draft.client_city, 'Praha')
  assert.equal(resolved.draft.client_email, undefined); assert.equal(resolved.draft.client_dic, undefined)
  const second = await resolveInvoiceCustomer(draft(), other, fixture.getDb)
  assert.equal(second.draft.client_id, otherClientId); assert.equal(second.draft.client_email, 'private@example.test')
  await assert.rejects(resolveInvoiceCustomer(draft({ client_id: otherClientId }), owner, fixture.getDb), { code: 'CLIENT_NOT_FOUND' })
  assert(fixture.calls.filter(call => call[0] === 'clients' && call[1] === 'eq' && call[2] === 'user_id').length >= 3)
})

test('Duplicate owned clients require a choice, and unknown recipients require identification', async () => {
  const fixture = database({ clients: [contact(), contact(owner, { id: otherClientId, ico: '87654321', city: 'Brno' }), contact(other, { id: 'private-id', ico: 'PRIVATE', city: 'Private city' })] })
  await assert.rejects(resolveInvoiceCustomer(draft(), owner, fixture.getDb), error => {
    assert.equal(error.code, 'AMBIGUOUS_CLIENT'); assert.equal(error.candidates.length, 2)
    assert(error.candidates.some(candidate => candidate.ico === '87654321'))
    assert(!JSON.stringify(error.candidates).includes('PRIVATE')); assert(!('id' in error.candidates[0])); return true
  })
  assert.equal((await resolveInvoiceCustomer(draft({ client_ico: '87654321' }), owner, fixture.getDb)).draft.client_city, 'Brno')
  assert.equal((await resolveInvoiceCustomer(draft({ client_city: 'Brno' }), owner, fixture.getDb)).draft.client_id, otherClientId)
  await assert.rejects(resolveInvoiceCustomer(draft({ client_name: 'Neznámý' }), owner, fixture.getDb), { code: 'CLIENT_NOT_FOUND' })
  assert.equal((await resolveInvoiceCustomer(draft({ client_name: 'Nový klient', client_ico: '33333333' }), owner, fixture.getDb)).customer, null)
  assert.equal((await resolveInvoiceCustomer(draft({ client_name: 'Nový klient', client_address: 'Nová 1', client_city: 'Plzeň' }), owner, fixture.getDb)).customer, null)
  const failed = database({}, { failTable: 'clients' })
  await assert.rejects(resolveInvoiceCustomer(draft(), owner, failed.getDb), { code: 'INVOICE_DATABASE_UNAVAILABLE' })
})

test('A sole nondefault sender is usable, multiple nondefault senders and absent profiles need setup', async () => {
  const single = database({ sender_profiles: [sender({ is_default: false }), sender({ user_id: other, name: 'Cizí firma' })] })
  assert.equal((await invoiceSender(owner, single.getDb)).name, 'Moje firma')
  const multiple = database({ sender_profiles: [sender({ is_default: false }), sender({ id: otherClientId, is_default: false })] })
  await assert.rejects(invoiceSender(owner, multiple.getDb), { code: 'SENDER_REQUIRED' })
  const empty = database()
  await assert.rejects(invoiceSender(owner, empty.getDb), { code: 'SENDER_REQUIRED' })
  const failed = database({}, { failTable: 'sender_profiles' })
  await assert.rejects(invoiceSender(owner, failed.getDb), { code: 'INVOICE_DATABASE_UNAVAILABLE' })
})

test('Unknown VAT produces the explicit follow-up and keeps resolved invoice details without a save confirmation', async () => {
  const fixture = database({ clients: [contact()], sender_profiles: [sender()] })
  for (const tax of [{ vat_payer: null }, { vat_payer: true, items: [{ description: 'Konzultace', quantity: 1, unit: 'h', unit_price: 5000, vat_rate: null }] }]) {
    const result = await answerAssistant(input('Pro ABC s.r.o. za konzultace 5000 Kč.' + (tax.vat_payer === true ? ' Jsem plátce DPH.' : '')), assistantDependencies(fixture, draft(tax), { prepareTask: noCall }))
    assert.equal(result.answer, progressQuestion('cs', tax.vat_payer === null ? 'invoice_tax_status' : 'invoice_tax_rates'))
    assert.equal(result.draft.client_id, clientId); assert.equal(result.draft.client_address, 'Vlastní 10')
    assert.equal(result.draftInAccount, true); assert.equal(result.draftScope, 'account-a-scope')
    assert.equal(result.confirmation, undefined)
  }
  assert.equal(fixture.claims.size, 0); assert(!fixture.calls.some(call => call[1] === 'insert'))
})

test('Ambiguous customers and missing sender profiles return actionable questions without claiming a save', async () => {
  const duplicate = database({ clients: [contact(), contact(owner, { id: otherClientId, ico: '87654321', city: 'Brno' })], sender_profiles: [sender()] })
  const ambiguous = await answerAssistant(input('Připrav pro ABC s.r.o. konzultace za 5000 Kč, nejsem plátce.'), assistantDependencies(duplicate, draft()))
  assert(ambiguous.answer.startsWith(invoiceCopy('cs').ambiguous)); assert(ambiguous.answer.includes('Brno')); assert.equal(ambiguous.confirmation, undefined)
  const missing = database({ clients: [contact()] })
  const result = await answerAssistant(input('Připrav pro ABC s.r.o. konzultace za 5000 Kč, nejsem plátce.'), assistantDependencies(missing, draft()))
  assert.equal(result.answer, invoiceCopy('cs').sender); assert.deepEqual(result.actions, [appLink('cs', 'sender_profiles')])
  assert.equal(result.draft.client_name, 'ABC s.r.o.'); assert.equal(result.confirmation, undefined)
  assert.equal(missing.claims.size, 0)
})

test('Signed invoice proposals contain the owned contact snapshot and reject contact changes before saving', async () => {
  const row = contact()
  const fixture = database({ clients: [row], sender_profiles: [sender()] })
  const confirmation = await prepareTask({ operation: 'create_invoice_draft', payload: draft({ client_address: 'Forged', client_email: 'injected@example.test', client_dic: 'CZ99999999' }) }, owner, 'cs', [], fixture.deps)
  const signed = verifyTask(confirmation.token, owner, secret)
  assert(signed); assert.equal(signed.task.payload.client_address, 'Vlastní 10')
  assert.equal(signed.task.payload.client_email, undefined); assert.equal(signed.task.payload.client_dic, undefined)
  assert(signed.task.payload.issue_date); assert(signed.task.payload.due_date)
  assert.equal(fixture.claims.size, 0)
  row.address = 'Změněná 20'
  await assert.rejects(claimTask(signed, fixture.deps), { code: 'TARGET_CHANGED' })
  assert.equal(fixture.claims.size, 0)
})

function compile(file, modules) {
  const exports = {}
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText
  vm.runInNewContext(code, { exports, require: name => name === '@/lib/runtime-log' ? { logRuntimeError() {} } : Object.hasOwn(modules, name) ? modules[name] : require(name), Request, Response, Headers, URL, Date, console })
  return exports
}

test('A confirmed draft reaches the existing invoice handler with owner, saved contacts, sender and calculated items', async () => {
  const fixture = database({ clients: [contact()], sender_profiles: [sender({ is_default: false })], users: [{ id: owner, plan: 'free', email: 'owner@example.test' }], invoices: [{ id: 'previous', user_id: owner, invoice_number: '20260001' }] })
  const confirmation = await prepareTask({ operation: 'create_invoice_draft', payload: draft({ client_address: 'Forged' }) }, owner, 'cs', [], fixture.deps)
  assert(!fixture.calls.some(call => call[0] === 'invoices' && call[1] === 'insert'))
  const signed = verifyTask(confirmation.token, owner, secret)
  assert(signed); await claimTask(signed, fixture.deps)
  assert.equal(fixture.claims.size, 1)
  const utils = compile('src/lib/utils.ts', {})
  const validation = compile('src/lib/invoiceValidation.ts', { '@/lib/utils': utils, '@/lib/logoSources': compile('src/lib/logoSources.ts', {}) })
  const invoiceApi = compile('src/app/api/invoices/route.ts', {
    '@clerk/nextjs/server': { auth: async () => ({ userId: owner }), currentUser: noCall },
    'next/server': { NextResponse: { json: (body, options) => Response.json(body, options) } },
    '@/lib/supabase': { createServiceClient: () => fixture.db },
    '@/lib/stripe': { getEffectivePlan: value => value },
    '@/lib/plan': { isPaid: () => false, freeClientLimitHit: async () => false, FREE_CLIENT_LIMIT: 5 },
    '@/lib/utils': utils,
    '@/lib/ensureUser': { regionForNewUser: noCall },
    '@/lib/userCountry': { getUserRegion: async () => ({ country: { currency: 'CZK', vatRates: [21, 12, 0] } }) },
    '@/lib/apiLocale': { apiT: async () => key => key },
    '@/lib/invoiceValidation': validation,
    '@/lib/invoicePersistence': compile('src/lib/invoicePersistence.ts', {}),
    '@/lib/invoiceLifecycle': { exchangeRateForIssue: noCall, logInvoiceEvent: async (_db, _id, userId, kind) => { assert.equal(userId, owner); assert.equal(kind, 'created') } },
  })
  const dispatch = compile('src/lib/assistant/task-dispatch.ts', {
    '@clerk/nextjs/server': { auth: async () => ({ userId: owner }) },
    '../supabase': { createServiceClient: () => fixture.db },
    '../utils': utils,
    './invoice-context': { invoiceSender: userId => invoiceSender(userId, fixture.getDb) },
    '../../app/api/invoices/route': invoiceApi,
  })
  const response = await dispatch.dispatchTask(signed.task, new Request('https://fakturo.online/api/assistant/execute', { method: 'POST', headers: { origin: 'https://fakturo.online', cookie: 'test-owned-session' } }))
  assert.equal(response.status, 201)
  const saved = await response.json()
  assert.equal(saved.user_id, owner); assert.equal(saved.status, 'draft'); assert.equal(saved.invoice_type, 'faktura')
  assert.equal(saved.client_name, 'ABC s.r.o.'); assert.equal(saved.client_address, 'Vlastní 10'); assert.equal(saved.client_id, undefined)
  assert.equal(saved.sender_name, 'Moje firma'); assert.equal(saved.sender_iban, 'CZ6508000000192000145399')
  assert.equal(saved.total, 5000); assert.equal(saved.subtotal, 5000); assert.equal(saved.vat_amount, 0)
  const items = fixture.rows.invoice_items
  assert.equal(items.length, 1); assert.equal(items[0].invoice_id, saved.id); assert.equal(items[0].unit_price, 2500); assert.equal(items[0].quantity, 2)
  await assert.rejects(claimTask(signed, fixture.deps), { code: 'TASK_USED' })
})
