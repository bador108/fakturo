import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import { createRequire } from 'node:module'
import ts from 'typescript'

const require = createRequire(import.meta.url)
const { startConnection, openTicket } = require('../desktop/handoff.cjs')
function compile(filename, mocks = {}) {
  const module = { exports: {} }
  const source = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText
  vm.runInNewContext(source, { module, exports: module.exports, require: name => {
    if (name in mocks) return mocks[name]
    throw Error(`Unexpected dependency: ${name}`)
  }, process, URL, Response, Request, ReadableStream, console })
  return module.exports
}
const nextResponse = { json: (value, init) => Response.json(value, init), redirect: (url, init) => new Response(null, { ...init, headers: { ...init.headers, Location: url } }) }

test('Desktop connection survives login only through the explicitly allowed return URL', () => {
  const { safeAuthReturnTo, authReturnHref } = compile('src/lib/auth/return-to.ts')
  const app = startConnection()
  const target = `/desktop/connect?state=${app.state}&key=${app.key}`
  for (const locale of ['', 'cs/', 'en/', 'de/', 'fr/', 'es/', 'it/', 'pl/', 'nl/', 'pt/', 'sk/']) assert.equal(safeAuthReturnTo(`/${locale}${target.slice(1)}`), target)
  assert.equal(authReturnHref('/sign-in', target), `/sign-in?returnTo=${encodeURIComponent(target)}`)
  for (const value of [target + '&userId=attacker', target + '#x', target.replace('state=', 'state=x'), target.replace('&key=', '&redirect='), 'https://attacker.test' + target, '/' + target, target.replace('/connect', '/callback'), '/desktop/connect?state=bad&key=bad']) assert.equal(safeAuthReturnTo(value), '/dashboard')
})

test('Ticket endpoint authenticates, rejects CSRF and encrypts only the current user ticket', async () => {
  let userId = 'user_verified', calls = 0
  const { isSameOriginRequest } = compile('src/lib/ai/origin.ts')
  const { POST } = compile('src/app/api/desktop/connect/route.ts', {
    '@clerk/nextjs/server': { auth: async () => ({ userId }), clerkClient: async () => ({ signInTokens: { createSignInToken: async input => { calls++; assert.equal(input.userId, 'user_verified'); assert.equal(input.expiresInSeconds, 90); return { token: 'secret-ticket' } } } }) },
    'next/server': { NextResponse: nextResponse }, '@/lib/ai/origin': { isSameOriginRequest }, '../../../../../desktop/handoff.cjs': require('../desktop/handoff.cjs'),
  })
  const app = startConnection()
  const request = (body = { state: app.state, key: app.key, userId: 'user_attacker' }, origin = 'https://fakturo.online', contentType = 'application/json') => new Request('https://fakturo.online/api/desktop/connect', { method: 'POST', headers: { ...(origin && { Origin: origin }), 'Content-Type': contentType }, body: typeof body === 'string' ? body : JSON.stringify(body) })
  assert.equal((await POST(request({}, 'https://attacker.test'))).status, 403)
  assert.equal((await POST(request({}, ''))).status, 403)
  assert.equal((await POST(request({}, 'https://fakturo.online', 'text/plain'))).status, 403)
  userId = null
  assert.equal((await POST(request())).status, 401)
  userId = 'user_verified'
  for (const invalid of [{}, { state: app.state, key: 'B'.repeat(87) }, '{bad', 'x'.repeat(1025)]) assert.equal((await POST(request(invalid))).status, 400)
  assert.equal(calls, 0)
  const response = await POST(request())
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('Cache-Control'), 'private, no-store')
  const { callback } = await response.json()
  assert.equal(openTicket(app, callback).ticket, 'secret-ticket')
  assert.equal(calls, 1)
})

test('Downloads require authentication and unavailable releases never redirect to a missing installer', async () => {
  let userId = null, url = null
  const { GET } = compile('src/app/api/desktop/download/route.ts', {
    '@clerk/nextjs/server': { auth: async () => ({ userId }) }, 'next/server': { NextResponse: nextResponse },
    'node:fs': { createReadStream: () => { throw Error('Must not read') } },
    'node:fs/promises': { stat: async () => { throw Error('No installer') } }, 'node:stream': require('node:stream'),
    '@/lib/desktop-release': { windowsRelease: () => ({ url }), WINDOWS_INSTALLER: 'FAKTURO-Desktop-Setup-1.0.0.exe', WINDOWS_INSTALLER_PATH: 'missing' },
  })
  assert.equal((await GET()).status, 401)
  userId = 'user_verified'
  assert.equal((await GET()).status, 503)
  url = 'https://releases.example.test/FAKTURO-Desktop-Setup-1.0.0.exe'
  const response = await GET()
  assert.equal(response.status, 307)
  assert.equal(response.headers.get('Location'), url)
  assert.equal(response.headers.get('Cache-Control'), 'private, no-store')
})
