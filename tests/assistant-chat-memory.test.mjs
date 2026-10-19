import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import { assistantRuntime } from '../scripts/faktik-runtime.mjs'

const runtime = assistantRuntime()
after(() => runtime.cleanup())
const { CHAT_MEMORY_KEY, CHAT_MEMORY_TTL, CHAT_MAX_MESSAGES, newChatMessage, loadChatMemory, saveChatMemory, clearChatMemory } = runtime.load('assistant/chat-memory.js')
const { conversationHistory } = runtime.load('assistant/conversation.js')
const { ConversationSession } = runtime.load('assistant/session.js')
const { taskCopy } = runtime.load('assistant/task-copy.js')
const ownerA = 'a'.repeat(64), ownerB = 'b'.repeat(64)
const instant = 1_800_000_000_000
const invoiceId = '11111111-1111-4111-8111-111111111111'
const invoiceUrl = `https://fakturo.online/invoices/${invoiceId}`
const token = 'test-signed-token-must-only-go-to-execute'
const draft = () => ({ client_name: 'Saved Customer ABC', client_ico: '12345678', client_country: 'CZ', currency: 'CZK', vat_payer: null, items: [{ description: 'Consultation', quantity: 1, unit: 'ks', unit_price: 5000, vat_rate: null }] })
const proposal = () => ({ title: 'Save invoice draft', lines: ['Saved Customer ABC', '5000 CZK'], token })
function storage() {
  const values = new Map()
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
  }
}
const memory = (messages = [newChatMessage('assistant', 'Remembered answer')], input = '', activityAt = instant) => ({ messages, input, activityAt })
const encoded = (scope, messages, input = '', activityAt = instant) => JSON.stringify({ version: 1, scope, messages, input, activityAt })

test('Temporary chat memory restores only after the same verified account and clears on an account switch', async () => {
  const cache = storage()
  const privateMessage = newChatMessage('assistant', 'Account A private client', { draft: draft(), draftInAccount: true, draftScope: ownerA, confirmation: proposal() })
  saveChatMemory(ownerA, memory([privateMessage], 'A private unfinished invoice'), cache)
  let verified = ownerA, resets = 0, visible = []
  const session = new ConversationSession(async () => verified, () => { resets++; visible = []; clearChatMemory(cache) }, () => {})
  assert.equal(session.lease(), null)
  const first = await session.refresh()
  visible = loadChatMemory(first.scope, instant, cache).messages
  assert.equal(visible[0].id, privateMessage.id)
  assert.equal(visible[0].draft.client_name, 'Saved Customer ABC')
  verified = ownerB
  await session.refresh()
  assert.equal(resets, 1)
  assert.deepEqual(visible, [])
  assert.equal(loadChatMemory(ownerB, instant, cache), null)
  assert.equal(cache.getItem(CHAT_MEMORY_KEY), null)
  assert(!session.matches(first))

  saveChatMemory(ownerA, memory([privateMessage]), cache)
  assert.equal(loadChatMemory(ownerB, instant, cache), null)
  assert.equal(cache.getItem(CHAT_MEMORY_KEY), null, 'A mismatched cache must not survive for later display')
  saveChatMemory(ownerA, memory([privateMessage]), cache)
  assert.equal(loadChatMemory(null, instant, cache), null)
  assert.equal(loadChatMemory('raw-user-id', instant, cache), null)
})

test('Two-hour expiry follows the last activity timestamp; reloads, saves and session polls do not extend it', async () => {
  const cache = storage()
  saveChatMemory(ownerA, memory(), cache)
  const session = new ConversationSession(async () => ownerA, () => {}, () => {})
  for (const elapsed of [1, 60_000, CHAT_MEMORY_TTL - 1]) {
    await session.refresh()
    const restored = loadChatMemory(session.lease().scope, instant + elapsed, cache)
    assert(restored)
    assert.equal(restored.activityAt, instant)
    saveChatMemory(ownerA, restored, cache)
    assert.equal(JSON.parse(cache.getItem(CHAT_MEMORY_KEY)).activityAt, instant)
  }
  assert.equal(loadChatMemory(ownerA, instant + CHAT_MEMORY_TTL, cache), null)
  assert.equal(cache.getItem(CHAT_MEMORY_KEY), null)
  const newerActivity = instant + 60_000
  saveChatMemory(ownerA, memory(undefined, 'New user input', newerActivity), cache)
  assert(loadChatMemory(ownerA, newerActivity + CHAT_MEMORY_TTL - 1, cache))
  assert.equal(loadChatMemory(ownerA, newerActivity + CHAT_MEMORY_TTL, cache), null)
})

test('Future, malformed and oversized caches are rejected; disabled storage never breaks the chat', () => {
  const cache = storage(), message = newChatMessage('assistant', 'Answer')
  for (const activityAt of [instant + 1, 'yesterday', null]) {
    cache.setItem(CHAT_MEMORY_KEY, encoded(ownerA, [message], '', activityAt))
    assert.equal(loadChatMemory(ownerA, instant, cache), null)
    assert.equal(cache.getItem(CHAT_MEMORY_KEY), null)
  }
  for (const value of ['{broken-json', 'x'.repeat(150_001), JSON.stringify({ version: 2 })]) {
    cache.setItem(CHAT_MEMORY_KEY, value)
    assert.equal(loadChatMemory(ownerA, instant, cache), null)
    assert.equal(cache.getItem(CHAT_MEMORY_KEY), null)
  }
  const blocked = {
    getItem: () => { throw Error('Storage blocked') },
    setItem: () => { throw Error('Storage quota') },
    removeItem: () => { throw Error('Storage blocked') },
  }
  assert.equal(loadChatMemory(ownerA, instant, blocked), null)
  assert.doesNotThrow(() => saveChatMemory(ownerA, memory(), blocked))
  assert.doesNotThrow(() => clearChatMemory(blocked))
  assert.equal(loadChatMemory(ownerA, instant), null, 'Server-side calls without browser storage are harmless')
})

test('Message IDs survive bounded history and reloads without duplicates or index-based identity changes', () => {
  const cache = storage()
  const messages = Array.from({ length: 65 }, (_, index) => newChatMessage(index % 2 ? 'assistant' : 'user', `Turn ${index}`))
  saveChatMemory(ownerA, memory(messages), cache)
  const restored = loadChatMemory(ownerA, instant, cache)
  assert.equal(restored.messages.length, CHAT_MAX_MESSAGES)
  assert.deepEqual(restored.messages.map(message => message.id), messages.slice(-CHAT_MAX_MESSAGES).map(message => message.id))
  const originalId = restored.messages[10].id
  const updated = restored.messages.map(message => message.id === originalId ? { ...message, completed: true } : message)
  saveChatMemory(ownerA, memory(updated), cache)
  const again = loadChatMemory(ownerA, instant, cache)
  assert.equal(again.messages.find(message => message.id === originalId).completed, true)
  const duplicate = again.messages[0]
  cache.setItem(CHAT_MEMORY_KEY, encoded(ownerA, [duplicate, duplicate, ...again.messages.slice(1)]))
  assert.equal(loadChatMemory(ownerA, instant, cache), null, 'Oversized message arrays are rejected before restoration')
  cache.setItem(CHAT_MEMORY_KEY, encoded(ownerA, [duplicate, duplicate, again.messages[1]]))
  assert.deepEqual(loadChatMemory(ownerA, instant, cache).messages.map(message => message.id), [duplicate.id, again.messages[1].id])
})

test('The 150k cache budget includes drafts, previews, tokens, links and the unfinished input', () => {
  const cache = storage()
  const largeDraft = { ...draft(), items: Array.from({ length: 20 }, () => ({ description: 'x'.repeat(500), quantity: 1, unit: 'ks', unit_price: 1, vat_rate: null })) }
  const messages = Array.from({ length: 40 }, (_, index) => newChatMessage('assistant', `Reply ${index} ${'a'.repeat(6000)}`, {
    draft: largeDraft, draftInAccount: true, draftScope: ownerA,
    confirmation: { title: 'Save draft', lines: Array.from({ length: 50 }, () => 'b'.repeat(900)), token: 'signed'.repeat(3000) },
    confirmationState: 'pending', actions: [{ title: 'Invoice', url: invoiceUrl }],
  }))
  saveChatMemory(ownerA, memory(messages, 'i'.repeat(9000)), cache)
  const raw = cache.getItem(CHAT_MEMORY_KEY)
  assert(raw)
  assert(raw.length <= 150_000)
  const restored = loadChatMemory(ownerA, instant, cache)
  assert(restored.messages.length > 0 && restored.messages.length < messages.length)
  assert.equal(restored.messages.at(-1).id, messages.at(-1).id)
  assert.equal(restored.input.length, 6000)
  assert.equal(restored.messages.at(-1).draft.items.length, 20)
  assert.equal(restored.messages.at(-1).confirmationState, 'pending')
})

test('Restored links reject unsafe URLs and saved invoice links must identify a canonical Fakturo record', () => {
  const cache = storage()
  const valid = newChatMessage('assistant', 'Saved draft', {
    citations: [
      { title: 'Verified source', url: 'https://example.test/help' },
      { title: 'JS', url: 'javascript:alert(1)' },
      { title: 'Credentials', url: 'https://username:password@example.test/help' },
    ],
    actions: [
      { title: 'Own invoices', url: 'https://fakturo.online/invoices' },
      { title: 'Foreign site', url: 'https://attacker.test/invoices' },
      { title: 'HTTP', url: 'http://fakturo.online/invoices' },
      { title: 'Credentials', url: 'https://user:password@fakturo.online/clients' },
    ],
    savedDraftUrl: invoiceUrl,
  })
  saveChatMemory(ownerA, memory([valid]), cache)
  const restored = loadChatMemory(ownerA, instant, cache).messages[0]
  assert.deepEqual(restored.citations, [{ title: 'Verified source', url: 'https://example.test/help' }])
  assert.deepEqual(restored.actions, [{ title: 'Own invoices', url: 'https://fakturo.online/invoices' }])
  assert.equal(restored.savedDraftUrl, invoiceUrl)
  saveChatMemory(ownerA, memory([{ ...valid, savedDraftUrl: `https://fakturo.online/en/invoices/${invoiceId}?from=chat#saved` }]), cache)
  assert.equal(loadChatMemory(ownerA, instant, cache).messages[0].savedDraftUrl, `https://fakturo.online/en/invoices/${invoiceId}`)
  for (const savedDraftUrl of [
    `https://attacker.test/invoices/${invoiceId}`,
    `http://fakturo.online/invoices/${invoiceId}`,
    `https://user:password@fakturo.online/invoices/${invoiceId}`,
    'https://fakturo.online/invoices/------------------------------------',
    `https://fakturo.online/zz/invoices/${invoiceId}`,
    `https://fakturo.online/invoices/${invoiceId}/extra`,
    `https://fakturo.online/not-invoices/${invoiceId}`,
  ]) {
    saveChatMemory(ownerA, memory([{ ...valid, savedDraftUrl }]), cache)
    assert.equal(loadChatMemory(ownerA, instant, cache).messages[0].savedDraftUrl, undefined, savedDraftUrl)
  }
})

test('Pending confirmation tokens persist only for server verification; terminal and interrupted cards never regain execution tokens', () => {
  const cache = storage()
  for (const state of ['pending', 'working', 'done', 'cancelled', 'failed', 'expired']) {
    const message = newChatMessage('assistant', 'A proposed account change', { confirmation: proposal(), confirmationState: state })
    saveChatMemory(ownerA, memory([message]), cache)
    const restored = loadChatMemory(ownerA, instant, cache).messages[0]
    assert.equal(restored.confirmationState, state === 'working' ? 'failed' : state)
    assert.equal(restored.confirmation.token, state === 'pending' ? token : '')
    assert.equal(restored.confirmation.title, 'Save invoice draft')
    if (state !== 'pending') assert(!cache.getItem(CHAT_MEMORY_KEY).includes(token))
  }
  const completed = newChatMessage('assistant', 'Saved', { confirmation: proposal(), completed: true })
  saveChatMemory(ownerA, memory([completed]), cache)
  const restored = loadChatMemory(ownerA, instant, cache).messages[0]
  assert.equal(restored.confirmationState, 'done')
  assert.equal(restored.confirmation.token, '')
  saveChatMemory(null, memory([newChatMessage('assistant', 'Public', { confirmation: proposal(), draft: draft(), draftInAccount: true, draftScope: ownerA, savedDraftUrl: invoiceUrl })]), cache)
  const anonymous = loadChatMemory(null, instant, cache).messages[0]
  assert.equal(anonymous.confirmation, undefined)
  assert.equal(anonymous.draft, undefined)
  assert.equal(anonymous.savedDraftUrl, undefined)
  const wrongDraft = newChatMessage('assistant', 'Reply', { draft: draft(), draftInAccount: true, draftScope: ownerB })
  saveChatMemory(ownerA, memory([wrongDraft]), cache)
  assert.equal(loadChatMemory(ownerA, instant, cache).messages[0].draft, undefined)
})

test('A lengthy invoice conversation retains earlier recipient details across eight rounds but never forwards confirmation tokens', () => {
  const messages = [newChatMessage('user', 'Create an invoice for Saved Customer ABC, company ID 12345678.')]
  for (let round = 0; round < 8; round++) {
    messages.push(newChatMessage('assistant', `Question ${round}: please specify another invoice detail.`))
    messages.push(newChatMessage('user', `Detail ${round}: supplied by the customer.`))
  }
  messages.push(newChatMessage('assistant', 'The draft needs checking.', { draft: draft(), confirmation: proposal(), confirmationState: 'pending', actions: [{ title: 'Invoice', url: invoiceUrl }] }))
  const history = conversationHistory(messages)
  assert(history.length > 10 && history.length <= 24)
  assert(history[0].content.includes('Saved Customer ABC'))
  const serialized = JSON.stringify(history)
  assert(serialized.includes('12345678'))
  assert(serialized.includes('Consultation'))
  assert(serialized.includes('5000'))
  assert(serialized.includes(invoiceUrl))
  assert(!serialized.includes(token))
  assert(history.reduce((sum, message) => sum + message.content.length, 0) <= 19_000)
  const many = Array.from({ length: 60 }, (_, index) => newChatMessage(index % 2 ? 'assistant' : 'user', `${index}: ${'x'.repeat(3000)}`))
  const bounded = conversationHistory(many)
  assert(bounded.length <= 24)
  assert(bounded.reduce((sum, message) => sum + message.content.length, 0) <= 19_000)
  assert.equal(bounded.at(-1).content, many.at(-1).content)
})

test('Model context distinguishes cancelled and uncertain writes instead of claiming they completed', () => {
  for (const [confirmationState, expected] of [
    ['cancelled', /cancelled by user; not executed/],
    ['working', /uncertain; check account before retrying/],
    ['failed', /uncertain; check account before retrying/],
    ['expired', /already used; check account before retrying/],
    ['done', /completed after confirmation/],
  ]) {
    const history = conversationHistory([newChatMessage('assistant', 'Proposal details', { confirmation: proposal(), confirmationState })])
    assert.match(history[0].content, expected)
    assert(!history[0].content.includes(token))
    if (confirmationState !== 'done') assert(!history[0].content.includes('completed after confirmation'))
    if (confirmationState === 'expired') assert(!history[0].content.includes('not executed'), 'A used proposal may have succeeded before its response was lost')
  }
  const filtered = conversationHistory([newChatMessage('assistant', 'Provider failed', { failed: true }), newChatMessage('user', 'Retry')])
  assert.deepEqual(filtered, [{ role: 'user', content: 'Retry' }])
})

function renderCard(initialState, options = {}) {
  const jsx = (type, props) => ({ type, props })
  let effects = 0
  const cleanup = []
  const modules = {
    react: {
      useState: initial => [initial, () => {}],
      useRef: initial => ({ current: initial }),
      useEffect: effect => { effects++; const dispose = effect(); if (typeof dispose === 'function') cleanup.push(dispose) },
    },
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'fragment' },
    '@/lib/assistant/task-copy': { taskCopy },
    '../BotcraftWidget.module.css': { default: {} },
  }
  const compiled = ts.transpileModule(fs.readFileSync('src/components/assistant/TaskConfirmationCard.tsx', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText
  const exports = {}
  vm.runInNewContext(compiled, {
    exports,
    require: name => { assert(name in modules, name); return modules[name] },
    fetch: options.fetcher ?? (() => { throw Error('Restoring a card must never execute a request') }),
    URL,
  })
  const tree = exports.TaskConfirmationCard({
    confirmation: proposal(), locale: 'en', initialState,
    session: options.session ?? { lease: () => ({ scope: ownerA, generation: 1 }), refresh: () => { throw Error('No automatic execution') } },
    onStateChange: options.onStateChange,
    onDone: options.onDone ?? (() => { throw Error('No automatic completion') }),
  })
  const buttons = [], text = []
  function walk(node) {
    if (Array.isArray(node)) node.forEach(walk)
    else if (typeof node === 'string') text.push(node)
    else if (node?.props) { if (node.type === 'button') buttons.push(node); walk(node.props.children) }
  }
  walk(tree)
  assert(effects > 0)
  return { buttons, text: text.join(' '), unmount: () => cleanup.forEach(dispose => dispose()) }
}

test('Actual confirmation card restores terminal and uncertain states without a confirmation button or automatic API call', () => {
  for (const state of ['done', 'cancelled', 'failed', 'expired', 'working']) {
    const card = renderCard(state)
    assert.equal(card.buttons.length, 0, state)
    if (state === 'done') assert(card.text.includes('The change was completed.'))
    if (state === 'cancelled') assert(card.text.includes('Cancelled'))
    if (state === 'failed') assert(card.text.includes('Check the status in the app before trying again.'))
  }
  const pending = renderCard('pending')
  assert.equal(pending.buttons.length, 2)
  assert(pending.text.includes('Confirm change'))
})

test('Closing a confirmation during session preflight performs no write and clears the parent working state', async () => {
  const deferred = () => { let resolve; const promise = new Promise(done => { resolve = done }); return { promise, resolve } }
  for (const nextOwner of [ownerA, ownerB]) {
    let read = async () => ownerA
    const session = new ConversationSession(() => read(), () => {}, () => {})
    await session.refresh()
    const checking = deferred(), started = deferred()
    read = () => { started.resolve(); return checking.promise }
    const parentStates = []
    let executions = 0, completions = 0
    const card = renderCard('pending', {
      session,
      onStateChange: state => parentStates.push(state),
      onDone: () => { completions++ },
      fetcher: async () => { executions++; return Response.json({ ok: true }) },
    })
    const confirming = card.buttons[0].props.onClick()
    await started.promise
    assert.deepEqual(parentStates, ['working'])
    card.unmount()
    checking.resolve(nextOwner)
    await confirming
    assert.equal(executions, 0, nextOwner)
    assert.equal(completions, 0, nextOwner)
    assert.deepEqual(parentStates, ['working', 'failed'], 'An abandoned preflight must not leave the remembered confirmation stuck in working')
  }
})
