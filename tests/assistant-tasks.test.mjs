import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import path from 'node:path'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
const require = createRequire(import.meta.url)
const load = name => require(path.join(process.env.FAKTIK_TEST_BUILD, name))
const { answerAssistant, parseAssistantRequest } = load('assistant/service.js')
const { directKnowledgeAnswer } = load('assistant/knowledge.js')
const { parseAppTask } = load('assistant/task-validation.js')
const { signTask, verifyTask } = load('assistant/task-token.js')
const { prepareTask, claimTask, TaskError } = load('assistant/task-server.js')
const { readAccount, periodStart } = load('assistant/account-tools.js')
const { APP_PAGES, appLink, taskCopy, taskPayloadLines } = load('assistant/tasks.js')
const { conversationHistory } = load('assistant/conversation.js')
const { parseModelAction } = load('assistant/gemini.js')
const { generateAction } = load('assistant/model.js')
const locales = ['cs','en','de','fr','es','it','pl','nl','pt','sk']
const id = '11111111-1111-4111-8111-111111111111'
const secret = 'test-only-task-signing-secret-32-characters'
const noCall = () => { throw new Error('Unexpected private operation or paid API call') }
const input = (text, messages = []) => parseAssistantRequest({ locale: 'cs', messages: [...messages, { role: 'user', content: text }] })
const json = value => new Response(JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(value) } }] }))
const model = fetcher => ({ provider: 'nvidia', model: 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning', apiKey: 'test-only-model-key', fetcher })
const dependencies = { config: null, consumeQuota: noCall, lookupCompany: noCall, privateContext: noCall, signInMessage: 'Přihlas se.' }

function database(rows = {}, plan = 'pro') {
  const calls = [], claimed = new Set()
  const db = { from(table) {
    const filters = []; let limit = Infinity, insert
    const query = {}
    for (const method of ['select','eq','ilike','in','lt','gte','order','limit']) query[method] = (...args) => {
      calls.push([table, method, ...args]); if (method === 'eq') filters.push(args); if (method === 'limit') limit = args[0]; return query
    }
    query.insert = value => { insert = value; calls.push([table, 'insert', value]); return query }
    const result = () => {
      if (insert) {
        const key = `${insert.bucket}:${insert.window_start}`
        if (claimed.has(key)) return { error: { code: '23505' } }
        claimed.add(key); return { error: null }
      }
      const data = (rows[table] ?? []).filter(row => filters.every(([key, value]) => row[key] === value))
      return { data: data.slice(0, limit), count: data.length, error: null }
    }
    query.maybeSingle = async () => { const response = result(); return { ...response, data: response.data?.[0] ?? null } }
    query.then = (resolve, reject) => Promise.resolve(result()).then(resolve, reject)
    return query
  } }
  return { calls, claimed, deps: { getDb: async () => db, getPlan: async () => plan, secret } }
}

test('Invoice commands start a real intake in ten languages without signup advice, model calls or FAQ matching', async () => {
  const prompts = ['Vytvoř mi fakturu','Create me an invoice','Erstelle mir eine Rechnung','Crée-moi une facture','Crea una factura','Crea una fattura','Wystaw mi fakturę','Maak een factuur','Cria uma fatura','Vytvor mi faktúru']
  for (const [index, locale] of locales.entries()) {
    assert.equal(directKnowledgeAnswer(prompts[index], locale), null)
    const reply = await answerAssistant(parseAssistantRequest({ locale, messages: [{ role: 'user', content: prompts[index] }] }), dependencies)
    assert.equal(reply.source, 'knowledge'); assert(reply.answer.length > 70); assert.equal(reply.citations.length, 0)
  }
  const messages = [{ role: 'user', content: 'Vytvoř mi fakturu' }, { role: 'assistant', content: 'Komu fakturuješ?' }]
  const followup = await answerAssistant(input('Jsem zaregistrovaný chci abys mi vytvořil fakturu', messages), dependencies)
  assert.match(followup.answer, /Komu ji vystavujeme/); assert(!/registr|generátor/.test(followup.answer))
  await assert.rejects(answerAssistant(input('Vytvoř mi fakturu', [{ role: 'user', content: 'Pro ABC za konzultaci 5000 CZK.' }]), dependencies), { code: 'MODEL_NOT_CONFIGURED' })
})

test('Real model contract uses verified session state, repairs malformed JSON once and never treats instructions as actions', async () => {
  let calls = 0
  const config = model(async (_url, options) => {
    calls++
    const body = JSON.parse(options.body), payload = JSON.parse(body.messages[1].content)
    assert.equal(payload.context.session.authenticated, true)
    assert(body.messages[0].content.includes('"type":"object"'))
    assert(!body.messages[0].content.includes('"type":"OBJECT"'))
    if (calls === 1) return json({ schema: 'not an action' })
    assert(body.messages[0].content.includes('previous reply was not a valid action'))
    return json({ answer: 'Komu fakturuješ a za co?' })
  })
  const result = await generateAction(config, [{ role: 'user', content: 'Jsem přihlášený a chci fakturu pro ABC.' }], 'cs', { session: { authenticated: true } })
  assert.equal(result.kind, 'answer'); assert.equal(calls, 2)
  assert.throws(() => parseModelAction({ kind: 'execute_sql', answer: 'Done', query: 'delete from users' }), { code: 'PROVIDER_ERROR' })
})

test('Account reads are scoped and bounded for every area; anonymous requests never touch database or billing', async () => {
  for (const area of ['invoices','clients','expenses','summary','profile','recurring','templates','notifications']) {
    assert.equal(await readAccount({ kind: 'read_account', area, answer: 'read' }, null, { getDb: noCall, getPlan: noCall }), null)
    const fixture = database()
    const result = await readAccount({ kind: 'read_account', area, answer: 'read', query: '%_ABC\\', user_id: 'victim' }, 'owner', fixture.deps)
    assert(result)
    assert(fixture.calls.some(call => call[1] === 'eq' && ['user_id','id'].includes(call[2]) && call[3] === 'owner'))
    assert(!JSON.stringify(fixture.calls).includes('victim'))
    assert(fixture.calls.filter(call => call[1] === 'limit').every(call => call[2] <= 1000))
  }
  const free = database({}, 'free')
  assert.equal((await readAccount({ kind: 'read_account', area: 'expenses' }, 'owner', free.deps)).error, 'START_REQUIRED')
  assert(!free.calls.length)
  assert.equal(periodStart('last_month', new Date('2026-01-01T12:00:00Z')), '2025-12-01')
  const totals = database({ invoices: [{ user_id: 'owner', status: 'paid', total: 100, currency: 'CZK' }, { user_id: 'owner', status: 'sent', total: 25, currency: 'EUR' }] })
  const summary = await readAccount({ kind: 'read_account', area: 'summary' }, 'owner', totals.deps)
  assert.equal(summary.totals.CZK.paid, 100); assert.equal(summary.totals.EUR.unpaid, 25)
  assert.equal(summary.truncated, false)
  assert(totals.calls.some(call => call[1] === 'in' && call[2] === 'invoice_type' && !call[3].includes('nabidka') && !call[3].includes('ddpp')))
})

test('Task validation rejects identity changes, arbitrary endpoints, invented taxes, malformed values and invalid dates', () => {
  for (const task of [
    { operation: 'execute_sql', payload: { sql: 'delete from users' } },
    { operation: 'create_client', payload: { name: 'ABC', user_id: 'victim' } },
    { operation: 'create_client', payload: { name: 'ABC', id } },
    { operation: 'send_invoice', id, payload: { email: 'a@example.test\nBcc: attacker@example.test' } },
    { operation: 'create_expense', payload: { vendor: 'ABC', amount: -1, currency: 'CZK', date: '2026-01-01' } },
    { operation: 'create_expense', payload: { vendor: 'ABC', amount: 1, currency: 'CZK', date: '2026-02-31' } },
    { operation: 'create_expense', payload: { vendor: 'ABC', amount: 1, currency: 'CZK', date: '2026-99-99' } },
    { operation: 'delete_invoice', id: '../other-user' },
    { operation: 'create_invoice_draft', payload: { client_name: 'ABC', currency: 'CZK', vat_payer: true, items: [{ description: 'Test', quantity: 1, unit_price: 100, vat_rate: null }] } },
  ]) assert.equal(parseAppTask(task), null)
  const task = parseAppTask({ operation: 'create_invoice_draft', payload: { client_name: 'ABC', currency: 'CZK', vat_payer: false, items: [{ description: 'Test', quantity: 1, unit_price: 100, vat_rate: null }] } })
  assert.equal(task.payload.items[0].vat_rate, 0)
})

test('Signed confirmations bind user, operation, expiry and data; replay claims are shared and fail closed', async () => {
  const row = { id, user_id: 'owner', invoice_number: '20260001', client_name: 'ABC', total: 100, currency: 'CZK', status: 'sent' }
  const fixture = database({ invoices: [row] })
  const confirmation = await prepareTask({ operation: 'mark_invoice_paid', id, payload: {} }, 'owner', 'cs', [], fixture.deps)
  assert.match(confirmation.title, /zaplacenou/); assert(confirmation.lines.some(line => line.includes('20260001')))
  assert.equal(fixture.claimed.size, 0)
  const signed = verifyTask(confirmation.token, 'owner', secret)
  assert(signed); assert.equal(verifyTask(confirmation.token, 'victim', secret), null)
  const [payload, sig] = confirmation.token.split('.')
  const altered = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(payload, 'base64url')), task: { operation: 'delete_invoice', id, payload: {} } })).toString('base64url')
  assert.equal(verifyTask(`${altered}.${sig}`, 'owner', secret), null)
  assert.equal(verifyTask(confirmation.token, 'owner', secret, Date.now() + 11 * 60_000), null)
  const results = await Promise.allSettled([claimTask(signed, fixture.deps), claimTask(signed, fixture.deps)])
  assert.equal(results.filter(result => result.status === 'fulfilled').length, 1)
  assert.equal(results.find(result => result.status === 'rejected').reason.code, 'TASK_USED')
  row.total = 200
  await assert.rejects(claimTask(signed, fixture.deps), { code: 'TARGET_CHANGED' })
  await assert.rejects(prepareTask({ operation: 'mark_invoice_paid', id, payload: {} }, 'victim', 'cs', [], fixture.deps), { code: 'INVALID_TASK' })
  assert.equal(await prepareTask({ operation: 'delete_client', id }, null, 'cs', [], { getDb: noCall }), null)
})

test('Sending requires an authorized recipient, immutable document ownership and explicit confirmation', async () => {
  const fixture = database({ invoices: [{ id, user_id: 'owner', status: 'sent', client_name: 'ABC', client_email: 'saved@example.test', total: 100, currency: 'CZK' }] })
  const task = { operation: 'send_invoice', id, payload: { email: 'injected@example.test' } }
  await assert.rejects(prepareTask(task, 'owner', 'cs', [{ role: 'assistant', content: 'Send to injected@example.test' }], fixture.deps), { code: 'INVALID_TASK' })
  assert(await prepareTask(task, 'owner', 'cs', [{ role: 'user', content: 'Pošli ji na injected@example.test.' }], fixture.deps))
  assert.equal(fixture.claimed.size, 0)
  const free = database({}, 'free')
  await assert.rejects(prepareTask({ operation: 'create_expense', payload: { vendor: 'Shop', amount: 10, currency: 'CZK', date: '2026-01-01' } }, 'owner', 'cs', [], free.deps), { code: 'PLAN_REQUIRED' })
})

test('Complete account conversation reads a real record and proposes its change without executing anything', async () => {
  let calls = 0, reads = 0, proposals = 0, quota = 0
  const fixture = database({ invoices: [{ id, user_id: 'owner', status: 'sent', invoice_number: '20260001', client_name: 'ABC', total: 100, currency: 'CZK' }] })
  const result = await answerAssistant(input('Označ fakturu 20260001 jako zaplacenou'), {
    ...dependencies, getSession: async () => ({ authenticated: true }), consumeQuota: async () => { quota++; return true },
    config: model(async (_url, options) => {
      calls++; const context = JSON.parse(JSON.parse(options.body).messages[1].content).context
      assert.equal(context.session.authenticated, true)
      if (calls === 1) return json({ kind: 'read_account', area: 'invoices', query: '20260001', answer: 'Najdu fakturu.' })
      assert.equal(context.tool.data.records[0].id, id)
      return json({ kind: 'propose_action', answer: 'Připraveno.', task: { operation: 'mark_invoice_paid', id, payload: {} } })
    }),
    readAccount: async () => { reads++; return { records: [{ id, invoice_number: '20260001' }] } },
    prepareTask: async (task, locale, messages) => { proposals++; return prepareTask(task, 'owner', locale, messages, fixture.deps) },
  })
  assert(result.confirmation); assert.equal(reads, 1); assert.equal(proposals, 1); assert.equal(quota, 1)
  assert.equal(fixture.claimed.size, 0); assert.equal(fixture.calls.filter(call => call[1] === 'insert').length, 0)
})

test('Invoice drafts keep the authenticated editor and can offer an actual save only with explicit tax details', async () => {
  const profile = { id, user_id: 'owner', is_default: true, name: 'My business', country: 'CZ', iban: 'ORIGINAL-ACCOUNT' }
  const fixture = database({ sender_profiles: [profile], clients: [{ id, user_id: 'owner', name: 'ABC', country: 'CZ' }] })
  const draft = { client_name: 'ABC', currency: 'CZK', vat_payer: false, items: [{ description: 'Consulting', quantity: 1, unit: 'h', unit_price: 5000, vat_rate: null }] }
  const result = await answerAssistant(input('Pro ABC za konzultaci 5000 CZK, nejsem plátce.'), {
    ...dependencies, config: model(async () => json({ kind: 'prepare_invoice', answer: 'Návrh ke kontrole.', draft })), consumeQuota: async () => true,
    getSession: async () => ({ authenticated: true }), prepareTask: (task, locale, messages) => prepareTask(task, 'owner', locale, messages, fixture.deps),
  })
  assert.equal(result.draftInAccount, true); assert(result.confirmation)
  const signed = verifyTask(result.confirmation.token, 'owner', secret)
  assert.equal(signed.task.operation, 'create_invoice_draft'); assert.equal(signed.task.payload.items[0].vat_rate, 0)
  assert.equal(signed.task.payload.sender_iban, undefined); assert(signed.task.payload.due_date)
  assert.equal(fixture.claimed.size, 0)
})

test('Displayed artifacts retain follow-up context without sending signed tokens or failed replies to the model', () => {
  const history = conversationHistory([{ role: 'user', content: 'Create an invoice' }, { role: 'assistant', content: 'A temporary connection error', failed: true }, { role: 'assistant', content: 'Review this change.', confirmation: { token: 'PRIVATE-TOKEN', title: 'Add customer', lines: ['ABC'] } }, { role: 'user', content: 'Change its name.' }])
  assert(!JSON.stringify(history).includes('PRIVATE-TOKEN')); assert(!JSON.stringify(history).includes('temporary connection'))
  assert(JSON.stringify(history).includes('ABC'))
  const bounded = conversationHistory(Array.from({ length: 10 }, () => ({ role: 'user', content: 'x'.repeat(6000) })))
  assert(bounded.reduce((sum, message) => sum + message.content.length, 0) <= 19000)
  for (const locale of locales) for (const page of APP_PAGES) {
    const link = appLink(locale, page)
    assert.equal(new URL(link.url).origin, 'https://fakturo.online'); assert(link.title && !link.title.includes('undefined'))
    assert(taskCopy(locale).confirm)
    assert(taskPayloadLines(locale, { name: 'ABC', amount: 100 }).every(line => !line.includes('undefined')))
  }
})

test('Execute endpoint authenticates and validates the signed task before claiming or dispatching it', async () => {
  let userId = 'owner', valid = true, claims = 0, writes = 0
  const modules = {
    '@clerk/nextjs/server': { auth: async () => ({ userId }) },
    'next/server': { NextResponse: { json: (data, options) => new Response(JSON.stringify(data), options) } },
    '@/lib/ai/body': { readBoundedBody: async req => new Uint8Array(await req.arrayBuffer()) },
    '@/lib/ai/origin': { isSameOriginRequest: req => req.headers.get('origin') === 'https://fakturo.online' },
    '@/lib/assistant/task-token': { verifyTask: (_token, principal) => valid && principal === 'owner' ? { locale: 'cs', task: { operation: 'mark_invoice_paid', id } } : null },
    '@/lib/assistant/task-server': { claimTask: async () => { claims++ }, TaskError, taskTarget: () => ({ page: 'invoices' }) },
    '@/lib/assistant/task-dispatch': { dispatchTask: async () => { writes++; return new Response(JSON.stringify({ id }), { status: 200 }) } },
    '@/lib/assistant/tasks': { appLink, validRecordId: value => value === id },
  }
  const compiled = ts.transpileModule(fs.readFileSync('src/app/api/assistant/execute/route.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  const exports = {}
  vm.runInNewContext(compiled, { exports, require: name => modules[name], Request, Response, TextDecoder, console })
  const post = (origin = 'https://fakturo.online') => exports.POST(new Request('https://fakturo.online/api/assistant/execute', { method: 'POST', headers: { origin }, body: JSON.stringify({ token: 'signed-token' }) }))
  assert.equal((await post('https://attacker.example')).status, 403)
  userId = null; assert.equal((await post()).status, 401)
  userId = 'owner'; valid = false; assert.equal((await post()).status, 409)
  assert.equal(claims, 0); assert.equal(writes, 0)
  valid = true; const response = await post()
  assert.equal(response.status, 200); assert.equal(response.headers.get('Cache-Control'), 'no-store')
  assert.equal(claims, 1); assert.equal(writes, 1)
  modules['@/lib/assistant/task-server'].claimTask = async () => { throw new TaskError('TASK_USED', 409) }
  assert.equal((await post()).status, 409)
  assert.equal(writes, 1)
})

test('All confirmed operations dispatch to fixed existing handlers and invoice creation keeps the owned sender profile', async () => {
  const calls = []
  const handler = (module, method) => async (req, args) => {
    const body = ['GET','DELETE'].includes(req.method) ? null : await req.json()
    calls.push({ module, method, url: req.url, cookie: req.headers.get('cookie'), id: (await args?.params)?.id, body })
    return new Response(JSON.stringify(method === 'GET' ? { id, status: 'draft', invoice_items: [{ description: 'Existing', quantity: 1, unit_price: 10, vat_rate: 0 }], sender_iban: 'OWNED-IBAN' } : { id }))
  }
  const profile = { name: 'Owned business', country: 'CZ', bank_account: 'OWNED-BANK', iban: 'OWNED-IBAN' }
  const modules = {
    '@clerk/nextjs/server': { auth: async () => ({ userId: 'owner' }) },
    '../supabase': { createServiceClient: () => ({ from: table => {
      const chain = {}; for (const name of ['select','eq','is','order','limit']) chain[name] = () => chain
      chain.maybeSingle = async () => ({ data: table === 'sender_profiles' ? profile : { invoice_number: '20260001' }, error: null })
      return chain
    } }) },
    '../utils': { generateInvoiceNumber: () => '20260002' },
    './invoice-context': { invoiceSender: async () => profile },
  }
  const compiled = ts.transpileModule(fs.readFileSync('src/lib/assistant/task-dispatch.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  const exports = {}
  vm.runInNewContext(compiled, { exports, require: name => modules[name] ?? Object.fromEntries(['GET','POST','PUT','PATCH','DELETE'].map(method => [method, handler(name, method)])), Request, Response, Headers, URL })
  const original = new Request('https://fakturo.online/api/assistant/execute', { method: 'POST', headers: { origin: 'https://fakturo.online', cookie: 'authorized-session', 'content-length': '5000' } })
  const operations = load('assistant/tasks.js').TASK_OPERATIONS
  for (const operation of operations) await exports.dispatchTask({ operation, id, payload: operation === 'update_invoice' ? { notes: 'Updated' } : operation === 'create_invoice_draft' ? { client_name: 'ABC', currency: 'CZK', vat_payer: false, items: [{ description: 'Consulting', quantity: 1, unit_price: 100, vat_rate: 0 }] } : {} }, original)
  assert.equal(calls.length, operations.length + 1)
  assert(calls.every(call => call.cookie === 'authorized-session' && new URL(call.url).origin === 'https://fakturo.online'))
  const paid = calls.find(call => call.body?.status === 'paid')
  assert.equal(paid.method, 'PATCH'); assert.equal(paid.id, id)
  const updated = calls.find(call => call.body?.notes === 'Updated')
  assert.equal(updated.method, 'PUT'); assert.equal(updated.body.sender_iban, 'OWNED-IBAN'); assert.equal(updated.body.items[0].description, 'Existing')
  const creation = calls.find(call => call.body?.invoice_number === '20260002')
  assert(creation); assert.equal(creation.body.status, 'draft'); assert.equal(creation.body.sender_iban, 'OWNED-IBAN'); assert.equal(creation.body.sender_bank, 'OWNED-BANK')
  assert.equal(creation.body.client_name, 'ABC')
})

test('A failed customer deletion cannot be reported as a successful confirmed operation', async () => {
  const query = { delete: () => query, eq: () => query, then: resolve => resolve({ error: { message: 'Database rejected deletion' } }) }
  const modules = { '@clerk/nextjs/server': { auth: async () => ({ userId: 'owner' }) }, 'next/server': { NextResponse: { json: (data, options) => new Response(JSON.stringify(data), options) } }, '@/lib/supabase': { createServiceClient: () => ({ from: () => query }) } }
  const compiled = ts.transpileModule(fs.readFileSync('src/app/api/clients/[id]/route.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  const exports = {}
  vm.runInNewContext(compiled, { exports, require: name => modules[name] })
  assert.equal((await exports.DELETE(new Request('https://fakturo.online/api/clients/test'), { params: { id } })).status, 500)
})
