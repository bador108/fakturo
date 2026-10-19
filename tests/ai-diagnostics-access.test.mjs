import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'

function routeHarness() {
  let userId = 'owner', verified = true, email = 'owner@example.test', clerkId = 'owner', quota = 'OK'
  let calls = 0, quotaCalls = 0
  class AssistantError extends Error { constructor(code) { super(code); this.code = code } }
  const modules = {
    '@clerk/nextjs/server': { auth: async () => ({ userId }), currentUser: async () => ({ id: clerkId, primaryEmailAddress: { emailAddress: email, verification: { status: verified ? 'verified' : 'unverified' } } }) },
    'next/server': { NextResponse: { json: (body, options = {}) => new Response(JSON.stringify(body), options) } },
    'node:fs/promises': { readFile: async () => new Uint8Array([137, 80, 78, 71]) },
    'node:path': { join: (...parts) => parts.join('/') },
    '@/lib/stripe': { isAdmin: value => value === 'owner@example.test' },
    '@/lib/ai/origin': { isSameOriginRequest: req => req.headers.get('origin') === 'https://fakturo.online' },
    '@/lib/ai/diagnostics': { checkNvidiaModels: async () => { calls++; return [{ role: 'chat', configured: true, status: 'OK' }] } },
    '@/lib/assistant/server-tools': { consumeQuota: async () => { quotaCalls++; if (quota !== 'OK' && quota !== 'RATE_LIMIT') throw new AssistantError(quota); return quota === 'OK' } },
    '@/lib/assistant/model': { AssistantError },
  }
  const compiled = ts.transpileModule(fs.readFileSync('src/app/api/assistant/diagnostics/route.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  const exports = {}
  vm.runInNewContext(compiled, { exports, require: name => { assert(name in modules, name); return modules[name] }, process })
  return {
    post: origin => exports.POST(new Request('https://fakturo.online/api/assistant/diagnostics', { method: 'POST', headers: { origin: origin ?? 'https://fakturo.online' } })),
    set: state => { if ('userId' in state) userId = state.userId; if ('verified' in state) verified = state.verified; if ('email' in state) email = state.email; if ('clerkId' in state) clerkId = state.clerkId; if ('quota' in state) quota = state.quota },
    calls: () => ({ calls, quotaCalls }),
  }
}
test('Only a verified authenticated administrator can trigger paid provider diagnostics', async () => {
  for (const [state, status] of [[{ userId: null }, 401], [{ verified: false }, 403], [{ email: 'customer@example.test' }, 403], [{ clerkId: 'another-user' }, 403]]) {
    const route = routeHarness(); route.set(state)
    assert.equal((await route.post()).status, status)
    assert.deepEqual(route.calls(), { calls: 0, quotaCalls: 0 })
  }
  const foreign = routeHarness()
  assert.equal((await foreign.post('https://attacker.example')).status, 403)
  assert.deepEqual(foreign.calls(), { calls: 0, quotaCalls: 0 })
})
test('Diagnostics distinguish quota migration failures from provider failures and respect exhausted limits', async () => {
  const route = routeHarness()
  const response = await route.post()
  assert.equal(response.status, 200); assert.equal(response.headers.get('Cache-Control'), 'no-store')
  assert.equal((await response.json()).quota, 'OK')
  route.set({ quota: 'MIGRATION_REQUIRED' })
  const report = await (await route.post()).json()
  assert.equal(report.quota, 'MIGRATION_REQUIRED'); assert.equal(report.models[0].status, 'OK')
  const limited = routeHarness(); limited.set({ quota: 'RATE_LIMIT' })
  assert.equal((await limited.post()).status, 429)
  assert.deepEqual(limited.calls(), { calls: 0, quotaCalls: 1 })
})
