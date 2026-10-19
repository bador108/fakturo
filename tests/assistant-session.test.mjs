import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
import ts from 'typescript'

const require = createRequire(import.meta.url)
const { ConversationSession, readConversationScope } = require(path.join(process.env.FAKTIK_TEST_BUILD, 'assistant/session.js'))
const { taskCopy } = require(path.join(process.env.FAKTIK_TEST_BUILD, 'assistant/task-copy.js'))
const alice = 'a'.repeat(64), bob = 'b'.repeat(64)
const deferred = () => { let resolve; const promise = new Promise(done => { resolve = done }); return { promise, resolve } }

test('Conversation history changes account only after a verified scope check, including anonymous sessions', async () => {
  let scope = null, resets = 0
  const statuses = []
  const session = new ConversationSession(async () => scope, () => { resets++ }, status => statuses.push(status))
  const anonymous = await session.refresh()
  assert(session.matches(anonymous)); assert.equal(resets, 0)
  scope = alice
  const first = await session.refresh()
  assert.equal(resets, 1); assert(!session.matches(anonymous)); assert(session.matches(first))
  session.invalidate()
  assert.equal(session.lease(), null); assert(!session.matches(first)); assert.equal(statuses.at(-1), 'unverified')
  await session.refresh()
  assert(session.matches(first)); assert.equal(resets, 1)
  scope = bob; await session.refresh()
  assert.equal(resets, 2); assert(!session.matches(first))
  scope = alice; await session.refresh()
  assert(!session.matches(first), 'A response from the first Alice session must stay stale after switching back')
  const current = session.lease()
  session.forget()
  assert.equal(session.lease(), null)
  await session.refresh()
  assert(!session.matches(current), 'A server-rejected conversation must be reset even when the account switched back')
})

test('Session failures clear old private context and invalidated lookups cannot overwrite a newer account', async () => {
  let next = () => Promise.resolve(alice), resets = 0
  const statuses = []
  const session = new ConversationSession(() => next(), () => { resets++ }, status => statuses.push(status))
  const old = await session.refresh()
  next = () => { throw new Error('Authentication unavailable') }
  assert.equal(await session.refresh(), null)
  assert.equal(resets, 1); assert.equal(statuses.at(-1), 'unavailable'); assert(!session.matches(old))
  next = () => Promise.resolve(alice)
  await session.refresh()
  assert(!session.matches(old))
  const delayed = deferred()
  next = () => delayed.promise
  const stale = session.refresh()
  await Promise.resolve()
  session.invalidate()
  next = () => Promise.resolve(bob)
  const latest = await session.refresh()
  delayed.resolve(alice)
  assert.equal(await stale, null)
  assert(session.matches(latest)); assert.equal(session.lease().scope, bob)
})

test('Concurrent scope checks share one request and malformed or cached session responses are rejected', async () => {
  const pending = deferred(); let calls = 0
  const session = new ConversationSession(() => { calls++; return pending.promise }, () => {}, () => {})
  const a = session.refresh(), b = session.refresh()
  assert.equal(a, b)
  pending.resolve(null)
  await a; assert.equal(calls, 1)
  const original = globalThis.fetch
  try {
    globalThis.fetch = async (url, options) => {
      assert.equal(url, '/api/assistant/session'); assert.equal(options.cache, 'no-store'); assert.equal(options.credentials, 'same-origin')
      return Response.json({ scope: alice })
    }
    assert.equal(await readConversationScope(), alice)
    for (const invalid of [{}, { scope: 'raw-user-id' }, { scope: 123 }]) {
      globalThis.fetch = async () => Response.json(invalid)
      await assert.rejects(readConversationScope())
    }
    globalThis.fetch = async () => Response.json({ scope: null }, { status: 503 })
    await assert.rejects(readConversationScope())
  } finally { globalThis.fetch = original }
})

test('Session endpoint returns a non-cacheable authenticated scope and never raw account identity or credentials', async () => {
  let userId = 'account-owner', unavailable = false, calls = 0
  const modules = {
    'node:crypto': { createHash },
    '@clerk/nextjs/server': { auth: async () => { calls++; if (unavailable) throw Error('private-provider-error'); return { userId, secretKey: 'never-return' } } },
    'next/server': { NextResponse: { json: (value, options) => Response.json(value, options) } },
  }
  const compiled = ts.transpileModule(fs.readFileSync('src/app/api/assistant/session/route.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  const exports = {}
  vm.runInNewContext(compiled, { exports, require: name => modules[name] })
  const request = cookie => new Request('https://fakturo.online/api/assistant/session', { headers: cookie ? { cookie } : {} })
  assert.deepEqual(await (await exports.GET(request())).json(), { scope: null }); assert.equal(calls, 0)
  const response = await exports.GET(request('__session=verified-session'))
  assert.equal(response.headers.get('Cache-Control'), 'private, no-store')
  assert.equal(response.headers.get('Vary'), 'Cookie, Authorization')
  assert.deepEqual(await response.json(), { scope: createHash('sha256').update(userId).digest('hex') })
  userId = null
  assert.deepEqual(await (await exports.GET(request('__session=expired-session'))).json(), { scope: null })
  unavailable = true
  const failure = await exports.GET(request('__session=unverifiable-session'))
  assert.equal(failure.status, 503); assert.deepEqual(await failure.json(), { code: 'SESSION_UNAVAILABLE' })
})

test('An account change between session preflight and chat POST never forwards old private history to the model', async () => {
  let userId = 'account-b', forwarded = 0
  const modules = {
    'node:crypto': { createHash },
    '@clerk/nextjs/server': { auth: async () => ({ userId }) },
    'next/server': { NextResponse: { json: (value, options) => Response.json(value, options) } },
    '@/lib/assistant/service': { parseAssistantRequest: value => value, answerAssistant: async () => { forwarded++; return { answer: 'Owned response' } }, AssistantError: class extends Error {} },
    '@/lib/assistant/server-tools': {}, '@/lib/assistant/account-tools': {}, '@/lib/assistant/task-server': {}, '@/lib/assistant/invoice-context': {},
    '@/lib/assistant/config': { assistantConfig: () => null },
    '@/lib/assistant/copy': { assistantCopy: () => ({ signIn: 'Sign in' }) },
    '@/lib/ai/body': { readBoundedBody: async req => new Uint8Array(await req.arrayBuffer()) },
    '@/lib/ai/origin': { isSameOriginRequest: () => true },
  }
  const compiled = ts.transpileModule(fs.readFileSync('src/app/api/assistant/chat/route.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  const exports = {}
  vm.runInNewContext(compiled, { exports, require: name => modules[name], TextDecoder, console })
  const request = scope => new Request('https://fakturo.online/api/assistant/chat', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-faktik-conversation-scope': scope }, body: JSON.stringify({ locale: 'cs', messages: [{ role: 'user', content: 'Account A private customer details' }] }) })
  const stale = await exports.POST(request(createHash('sha256').update('account-a').digest('hex')))
  assert.equal(stale.status, 409); assert.deepEqual(await stale.json(), { code: 'SESSION_CHANGED' }); assert.equal(forwarded, 0)
  await exports.POST(request(createHash('sha256').update(userId).digest('hex')))
  assert.equal(forwarded, 1)
  userId = null
  assert.equal((await exports.POST(request('anonymous'))).status, 200)
})

function confirmationButton(session, fetcher, onDone) {
  const jsx = (type, props) => ({ type, props })
  const modules = {
    react: { useState: initial => [initial, () => {}], useRef: initial => ({ current: initial }), useEffect: effect => { effect() } },
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'fragment' },
    '@/lib/assistant/task-copy': { taskCopy },
    '../BotcraftWidget.module.css': { default: {} },
  }
  const compiled = ts.transpileModule(fs.readFileSync('src/components/assistant/TaskConfirmationCard.tsx', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText
  const exports = {}
  vm.runInNewContext(compiled, { exports, require: name => modules[name], fetch: fetcher, URL })
  const tree = exports.TaskConfirmationCard({ confirmation: { token: 'signed-alice-task', title: 'Save draft', lines: ['Alice customer'] }, locale: 'cs', session, onDone })
  const buttons = []
  function walk(node) { if (Array.isArray(node)) node.forEach(walk); else if (node?.props) { if (node.type === 'button') buttons.push(node); walk(node.props.children) } }
  walk(tree)
  return buttons[0].props.onClick
}

test('A visible confirmation from account A cannot dispatch after switching to account B', async () => {
  let scope = alice, writes = 0, completed = 0
  const session = new ConversationSession(async () => scope, () => {}, () => {})
  await session.refresh()
  const confirm = confirmationButton(session, async () => { writes++; return Response.json({ ok: true }) }, () => { completed++ })
  scope = bob
  await confirm()
  assert.equal(writes, 0); assert.equal(completed, 0)
})

test('A previous account execution result cannot append success or actions to the new account history', async () => {
  let scope = alice, completed = 0
  const posted = deferred(), result = deferred()
  const session = new ConversationSession(async () => scope, () => {}, () => {})
  await session.refresh()
  const confirm = confirmationButton(session, async () => { posted.resolve(); return result.promise }, () => { completed++ })
  const running = confirm()
  await posted.promise
  scope = bob
  result.resolve(Response.json({ ok: true, action: { title: 'Alice invoice', url: 'https://fakturo.online/invoices/11111111-1111-4111-8111-111111111111' } }))
  await running
  assert.equal(completed, 0)
})
