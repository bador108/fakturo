import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'

const compiled = ts.transpileModule(fs.readFileSync('src/lib/forms/use-generator-session.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
const ownerA = 'a'.repeat(64), ownerB = 'b'.repeat(64)
const settle = () => new Promise(resolve => setImmediate(resolve))
function target() {
  const listeners = new Map()
  return {
    addEventListener(name, listener) { const values = listeners.get(name) ?? new Set(); values.add(listener); listeners.set(name, values) },
    removeEventListener(name, listener) { listeners.get(name)?.delete(listener) },
    emit(name) { for (const listener of [...(listeners.get(name) ?? [])]) listener({ type: name }) },
  }
}
function runtime() {
  const window = { ...target(), setInterval: () => 1 }, document = { ...target(), visibilityState: 'visible' }
  const effects = [], states = [], calls = []
  let resets = 0
  const react = {
    useCallback: fn => fn,
    useRef: initial => ({ current: initial }),
    useState: initial => { const index = states.length; states.push(initial); return [initial, next => { states[index] = typeof next === 'function' ? next(states[index]) : next }] },
    useEffect: effect => effects.push(effect),
  }
  const module = { exports: {} }
  vm.runInNewContext(compiled, { module, exports: module.exports, window, document, clearInterval() {}, require: name => {
    if (name === 'react') return react
    if (name === '@/lib/assistant/session') return { readConversationScope: () => new Promise((resolve, reject) => calls.push({ resolve, reject })) }
    throw Error(`Unexpected dependency ${name}`)
  } })
  const api = module.exports.useGeneratorSession(() => { resets++ })
  let cleanup
  return {
    ...api, window, document, calls,
    mount() { cleanup = effects[0]() },
    unmount() { cleanup() },
    snapshot: () => ({ scope: states[0], status: states[1], resets }),
  }
}

test('Generator focus cannot reuse a pre-blur response or let its finally remove the fresh pending check', async () => {
  const app = runtime()
  app.mount()
  app.calls[0].resolve(ownerA)
  await settle()
  assert.equal(app.snapshot().scope, ownerA)
  const beforeBlur = app.verify().catch(() => null)
  app.window.emit('blur')
  app.window.emit('focus')
  assert.equal(app.calls.length, 3)
  const fresh = app.verify()
  app.calls[1].resolve(ownerA)
  await beforeBlur
  assert.deepEqual(app.snapshot(), { scope: ownerA, status: 'verifying', resets: 0 })
  assert.equal(app.verify(), fresh, 'An old finally cannot clear the new pending promise')
  assert.equal(app.calls.length, 3)
  app.calls[2].resolve(ownerB)
  await fresh
  assert.deepEqual(app.snapshot(), { scope: ownerB, status: 'ready', resets: 1 })
  app.unmount()
})

test('Generator hidden/visible starts a new check and ignores failure from before the account switch', async () => {
  const app = runtime()
  app.mount()
  app.document.visibilityState = 'hidden'
  app.document.emit('visibilitychange')
  app.document.visibilityState = 'visible'
  app.document.emit('visibilitychange')
  const fresh = app.verify()
  assert.equal(app.calls.length, 2)
  app.calls[0].reject(Error('Old network failure'))
  await settle()
  assert.equal(app.snapshot().status, 'verifying')
  app.calls[1].resolve(ownerB)
  await fresh
  assert.deepEqual(app.snapshot(), { scope: ownerB, status: 'ready', resets: 0 })
  app.unmount()
})

test('Generator strict-effect remount rejects the first lifecycle response even while the second lifecycle is mounted', async () => {
  const app = runtime()
  app.mount()
  app.unmount()
  app.mount()
  const fresh = app.verify()
  assert.equal(app.calls.length, 2)
  app.calls[0].resolve(ownerA)
  await settle()
  assert.deepEqual(app.snapshot(), { scope: undefined, status: 'verifying', resets: 0 })
  assert.equal(app.verify(), fresh)
  app.calls[1].resolve(ownerB)
  await fresh
  assert.deepEqual(app.snapshot(), { scope: ownerB, status: 'ready', resets: 0 })
  app.unmount()
})
