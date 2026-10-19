// Transport and contract regressions with mocked provider replies; these do not assess live model quality.
import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import { createHash } from 'node:crypto'
import ts from 'typescript'
import { assistantRuntime } from '../scripts/faktik-runtime.mjs'

const runtime = assistantRuntime()
after(() => runtime.cleanup())
const { generateAction, AssistantError } = runtime.load('assistant/model.js')
const { parseModelAction } = runtime.load('assistant/gemini.js')
const { parseInvoiceDraft } = runtime.load('assistant/draft.js')
const { answerAssistant, parseAssistantRequest } = runtime.load('assistant/service.js')
const id = '11111111-1111-4111-8111-111111111111'
const unexpected = () => { throw new Error('Unexpected private operation') }
const messages = [{ role: 'user', content: 'Pro ABC za konzultaci 5000 CZK.' }]
const rawDraft = () => ({
  client_name: 'ABC', client_id: null, client_country: null, currency: 'CZK', vat_payer: null,
  items: [{ description: 'Konzultace', quantity: 1, unit: 'ks', unit_price: 5000, vat_rate: null }],
})
function mockedModel(action) {
  let calls = 0
  return {
    config: {
      provider: 'nvidia', model: 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning', apiKey: 'test-only-nvapi-contract',
      fetcher: async (_url, options) => {
        calls++
        const body = JSON.parse(options.body)
        assert.equal(body.response_format.type, 'json_object')
        return Response.json({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(action) } }] })
      },
    },
    calls: () => calls,
  }
}

test('Mocked NVIDIA replies with unused null or empty optional fields succeed in one request, without repair', async () => {
  for (const action of [
    { kind: 'answer', answer: 'Komu fakturuješ?', id: null, offset: null, area: null, page: null, task: null, draft: null },
    { kind: 'answer', answer: 'Komu fakturuješ?', id: '', offset: '', area: '', page: '', task: {}, draft: {} },
    { kind: 'read_account', area: 'clients', answer: 'Načtu tvoje klienty.', id: null, offset: null },
    { kind: 'read_account', area: 'clients', answer: 'Načtu tvoje klienty.', id: '', offset: '' },
    { kind: 'navigate', page: 'clients', answer: 'Tady jsou klienti.', id: null, offset: null },
    { kind: 'navigate', page: 'clients', answer: 'Tady jsou klienti.', id: '', offset: '' },
    { kind: 'prepare_invoice', answer: 'Doplníme daňové údaje.', id: null, offset: null, draft: rawDraft() },
  ]) {
    const provider = mockedModel(action)
    const result = await generateAction(provider.config, messages, 'cs', { session: { authenticated: true } })
    assert.equal(result.kind, action.kind)
    assert.equal(result.answer, action.answer)
    assert.equal(provider.calls(), 1, JSON.stringify(action))
    assert.equal(result.id, undefined)
    assert.equal(result.offset, undefined)
  }
})

test('Optional references are validated only for actions that use them; nonempty malformed tool inputs still fail', () => {
  const answer = parseModelAction({ kind: 'answer', answer: 'Doplň částku.', id: '../unused', offset: { unused: true } })
  assert.equal(answer.kind, 'answer')
  assert.equal(answer.id, undefined)
  assert.equal(answer.offset, undefined)
  assert.equal(parseModelAction({ kind: 'navigate', answer: 'Klienti', page: 'clients', offset: -999 }).offset, undefined)
  assert.equal(parseModelAction({ kind: 'read_account', answer: 'Detail', area: 'clients', id, offset: 0 }).id, id)
  for (const action of [
    { kind: 'read_account', area: 'clients', answer: 'Detail', id: '../other-account' },
    { kind: 'navigate', page: 'invoices', answer: 'Detail', id: 'not-a-record-id' },
    { kind: 'read_account', area: 'clients', answer: 'Seznam', id: ' ' },
    { kind: 'read_account', area: 'clients', answer: 'Seznam', offset: -1 },
    { kind: 'read_account', area: 'clients', answer: 'Seznam', offset: 10001 },
    { kind: 'read_account', area: 'clients', answer: 'Seznam', offset: 1.5 },
    { kind: 'read_account', area: 'clients', answer: 'Seznam', offset: '25' },
    { kind: 'read_account', area: null, answer: 'Chybí oblast' },
    { kind: 'navigate', page: null, answer: 'Chybí stránka' },
    { kind: 'lookup_company', ico: null, answer: 'Chybí IČO' },
    { kind: 'find_customer', query: null, answer: 'Chybí hledaný klient' },
    { kind: 'search_web', query: '', answer: 'Chybí dotaz' },
  ]) assert.throws(() => parseModelAction(action), { code: 'PROVIDER_ERROR' }, JSON.stringify(action))
})

test('Unknown actions and unsafe writes stay rejected despite tolerance for irrelevant optional fields', async () => {
  for (const action of [
    { kind: 'execute_sql', answer: 'Hotovo', id: null, query: 'delete from users' },
    { kind: 'propose_action', answer: 'Hotovo', task: { operation: 'transfer_money', payload: { amount: 5000 } } },
    { kind: 'propose_action', answer: 'Hotovo', task: { operation: 'create_client', payload: { name: 'ABC', user_id: 'victim' } } },
    { kind: 'propose_action', answer: 'Hotovo', task: { operation: 'delete_invoice', id: '../victim', payload: {} } },
    { kind: 'prepare_invoice', answer: 'Hotovo', draft: { ...rawDraft(), items: [{ description: 'Služba', quantity: 1, unit_price: -5000 }] } },
  ]) assert.throws(() => parseModelAction(action), { code: 'PROVIDER_ERROR' }, JSON.stringify(action))

  const provider = mockedModel({ kind: 'propose_action', answer: 'Hotovo', task: { operation: 'execute_sql', payload: { sql: 'drop table invoices' } } })
  await assert.rejects(generateAction(provider.config, messages, 'cs', {}), error => {
    assert.equal(error.code, 'PROVIDER_ERROR')
    assert.equal(error.details.reason, 'INVALID_OUTPUT')
    return true
  })
  assert.equal(provider.calls(), 2, 'An invalid operation must not become an accepted action after the bounded repair attempt')
})

test('Drafts omit empty optional references, retain unknown taxes and reject malformed nonempty references', () => {
  for (const absent of [undefined, null, '']) {
    const result = parseInvoiceDraft({ ...rawDraft(), client_id: absent, client_country: absent })
    assert(result)
    assert.equal(result.client_id, undefined)
    assert.equal(result.client_country, undefined)
    assert.equal(result.vat_payer, null)
    assert.equal(result.items[0].vat_rate, null)
    assert.equal(result.items[0].unit_price, 5000)
  }
  const identified = parseInvoiceDraft({ ...rawDraft(), client_id: id, client_country: 'CZ' })
  assert.equal(identified.client_id, id)
  assert.equal(identified.client_country, 'CZ')
  for (const patch of [
    { client_id: '../victim' }, { client_id: 123 }, { client_id: ' ' },
    { client_country: 'Made-up-country' }, { client_country: 123 }, { client_country: ' ' },
  ]) assert.equal(parseInvoiceDraft({ ...rawDraft(), ...patch }), null, JSON.stringify(patch))
  assert.equal(parseInvoiceDraft({ ...rawDraft(), items: [] }), null)
  assert.equal(parseInvoiceDraft({ ...rawDraft(), items: [{ quantity: 1, unit_price: 5000, vat_rate: null }] }), null)
})

test('A mocked partial invoice asks about tax while preserving known invoice details and performing no save', async () => {
  const provider = mockedModel({ kind: 'prepare_invoice', answer: 'Připravil jsem podklady.', id: null, offset: null, draft: rawDraft() })
  let resolved = 0, quota = 0
  const reply = await answerAssistant(parseAssistantRequest({ locale: 'cs', messages }), {
    config: provider.config,
    getSession: async () => ({ authenticated: true, draftScope: 'a'.repeat(64) }),
    consumeQuota: async () => { quota++; return true },
    lookupCompany: unexpected, privateContext: unexpected, readAccount: unexpected, prepareTask: unexpected,
    resolveInvoice: async draft => { resolved++; return draft },
    signInMessage: 'Přihlas se.',
  })
  assert.equal(provider.calls(), 1)
  assert.equal(quota, 1)
  assert.equal(resolved, 1)
  assert.match(reply.answer, /plátce DPH/)
  assert.equal(reply.draft.client_name, 'ABC')
  assert.equal(reply.draft.items[0].description, 'Konzultace')
  assert.equal(reply.draft.items[0].unit_price, 5000)
  assert.equal(reply.draft.vat_payer, null)
  assert.equal(reply.draft.items[0].vat_rate, null)
  assert.equal(reply.draftInAccount, true)
  assert.equal(reply.confirmation, undefined)
})

function errorRoute(error) {
  const logs = []
  let invoked = 0
  const modules = {
    'node:crypto': { createHash },
    '@clerk/nextjs/server': { auth: async () => ({ userId: 'test-account-owner' }) },
    'next/server': { NextResponse: { json: (value, options) => Response.json(value, options) } },
    '@/lib/assistant/service': {
      parseAssistantRequest,
      AssistantError,
      answerAssistant: async () => { invoked++; throw error },
    },
    '@/lib/assistant/server-tools': {}, '@/lib/assistant/account-tools': {}, '@/lib/assistant/task-server': {}, '@/lib/assistant/invoice-context': {},
    '@/lib/assistant/config': { assistantConfig: () => ({ apiKey: 'never-log-the-api-key' }) },
    '@/lib/assistant/copy': { assistantCopy: () => ({ signIn: 'Sign in' }) },
    '@/lib/ai/body': { readBoundedBody: async req => new Uint8Array(await req.arrayBuffer()) },
    '@/lib/ai/origin': { isSameOriginRequest: () => true },
  }
  const compiled = ts.transpileModule(fs.readFileSync('src/app/api/assistant/chat/route.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  const exports = {}
  vm.runInNewContext(compiled, {
    exports, TextDecoder,
    require: name => { assert(name in modules, name); return modules[name] },
    console: { error: (...args) => logs.push(JSON.parse(JSON.stringify(args))) },
  })
  return {
    logs,
    invoked: () => invoked,
    post: () => exports.POST(new Request('https://fakturo.online/api/assistant/chat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ locale: 'cs', messages: [{ role: 'user', content: 'Private customer Jane and invoice 12345' }] }),
    })),
  }
}

test('Actual chat POST exposes only the error code and logs bounded provider diagnostics without private payloads', async () => {
  const error = new AssistantError('PROVIDER_ERROR', 502, {
    reason: 'INVALID_OUTPUT', httpStatus: 410,
    providerText: 'PRIVATE-provider-body', messages: 'PRIVATE-conversation', apiKey: 'never-log-the-api-key',
  })
  error.message = 'PRIVATE-raw-error-message'
  const route = errorRoute(error)
  const response = await route.post()
  assert.equal(route.invoked(), 1)
  assert.equal(response.status, 502)
  assert.equal(response.headers.get('Cache-Control'), 'no-store')
  assert.deepEqual(await response.json(), { code: 'PROVIDER_ERROR' })
  assert.deepEqual(route.logs, [['Faktík chat unavailable', { code: 'PROVIDER_ERROR', reason: 'INVALID_OUTPUT', httpStatus: 410 }]])
  const logged = JSON.stringify(route.logs)
  for (const secret of ['PRIVATE-', 'never-log-the-api-key', 'Private customer Jane', 'test-account-owner', 'stack', 'providerText']) assert(!logged.includes(secret), secret)
})

test('Actual chat POST never logs malformed HTTP statuses or unexpected error text, and skips logs for client limits', async () => {
  for (const httpStatus of ['410', 99, 600, 500.5, Infinity, NaN]) {
    const route = errorRoute(new AssistantError('PROVIDER_ERROR', 502, { reason: 'HTTP_ERROR', httpStatus }))
    const response = await route.post()
    assert.equal(response.status, 502)
    assert.deepEqual(route.logs, [['Faktík chat unavailable', { code: 'PROVIDER_ERROR', reason: 'HTTP_ERROR' }]])
  }
  const unexpectedRoute = errorRoute(new Error('secret=private-error-with-api-key'))
  const response = await unexpectedRoute.post()
  assert.equal(response.status, 502)
  assert.deepEqual(await response.json(), { code: 'PROVIDER_ERROR' })
  assert.deepEqual(unexpectedRoute.logs, [['Faktík chat unavailable', { code: 'PROVIDER_ERROR' }]])
  const limited = errorRoute(new AssistantError('RATE_LIMIT', 429, { reason: 'HTTP_ERROR', httpStatus: 429 }))
  assert.equal((await limited.post()).status, 429)
  assert.deepEqual(limited.logs, [])
})
