import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import { createRequire } from 'node:module'
import ts from 'typescript'
import { renderToStaticMarkup } from 'react-dom/server'

const require = createRequire(import.meta.url)
const env = { HEALTHCHECK_SECRET: 'monitor-secret-that-is-at-least-32-characters', NEXT_PUBLIC_SUPABASE_URL: 'https://health-fixture.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'database-fixture', CLERK_SECRET_KEY: 'clerk-fixture', STRIPE_SECRET_KEY: 'stripe-fixture', RESEND_API_KEY: 'email-fixture' }

function compile(file, mocks = {}, globals = {}) {
  const module = { exports: {} }
  const source = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText
  vm.runInNewContext(source, {
    module, exports: module.exports, require: name => Object.hasOwn(mocks, name) ? mocks[name] : require(name),
    process: { env }, console, URL, Request, Response, Buffer, Date, AbortController, setTimeout, clearTimeout,
    ...globals,
  }, { filename: file })
  return module.exports
}

test('Runtime logging allowlists operational fields and drops URLs, business data, sessions and exceptions', () => {
  const entries = []
  const logger = compile('src/lib/runtime-log.ts', {}, { console: { error: value => entries.push(JSON.parse(value)) } })
  logger.logRuntimeError({ source: 'request', area: 'documents', method: 'POST', status: 500, error: new Error('customer invoice with secret'), authorization: 'Bearer fixture-private', email: 'customer@example.test', url: '/f/private-token' })
  assert.deepEqual(entries[0], { event: 'fakturo.runtime_error', source: 'request', area: 'documents', code: 'UNEXPECTED_ERROR', method: 'POST', status: 500 })
  logger.logRuntimeError({ source: 'customer-data', area: 'private-key', code: 'private-provider-error', method: 'session-ticket', status: 99 })
  assert.deepEqual(entries[1], { event: 'fakturo.runtime_error', source: 'handled', area: 'other', code: 'UNEXPECTED_ERROR' })
  const { onRequestError } = compile('src/instrumentation.ts', { '@/lib/runtime-log': logger })
  onRequestError(new Error('private details'), { method: 'GET', path: '/f/private-token?secret=value', headers: { authorization: 'private' } }, { routePath: '/api/invoices/[id]/send' })
  assert.deepEqual(entries[2], { event: 'fakturo.runtime_error', source: 'request', area: 'email', code: 'UNEXPECTED_ERROR', method: 'GET', status: 500 })
})

test('Health route fails closed before probing and uses only its dedicated authorization secret', async () => {
  let calls = 0
  const secretEnv = { ...env }
  const route = compile('src/app/api/health/route.ts', {
    'next/server': { NextResponse: { json: (body, init) => Response.json(body, init) } },
    '@/lib/health': { checkDependencies: async () => { calls++; return { status: 'ok', checks: {} } } },
    '@/lib/runtime-log': { logRuntimeError() {} },
  }, { process: { env: secretEnv } })
  const req = authorization => new Request('https://fakturo.test/api/health', { headers: authorization ? { authorization } : {} })
  for (const token of [undefined, 'Bearer undefined', 'Bearer bad', 'Bearer cron-fixture']) assert.equal((await route.GET(req(token))).status, 401)
  assert.equal(calls, 0)
  delete secretEnv.HEALTHCHECK_SECRET
  assert.equal((await route.GET(req('Bearer undefined'))).status, 503)
  secretEnv.HEALTHCHECK_SECRET = 'short'
  assert.equal((await route.GET(req('Bearer short'))).status, 503)
  assert.equal(calls, 0)
  secretEnv.HEALTHCHECK_SECRET = env.HEALTHCHECK_SECRET
  const response = await route.GET(req(`Bearer ${env.HEALTHCHECK_SECRET}`))
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'private, no-store, max-age=0')
  assert.equal(response.headers.get('vary'), 'Authorization')
  assert.equal(calls, 1)
})

test('Only the exact monitor route bypasses Clerk middleware, so Clerk failure remains diagnosable', () => {
  let clerkCalls = 0
  const countries = { LOCALES: ['cs', 'en'], DEFAULT_LOCALE: 'cs' }
  const { default: middleware } = compile('src/middleware.ts', {
    '@clerk/nextjs/server': { clerkMiddleware: () => () => { clerkCalls++; throw new Error('Clerk unavailable') }, createRouteMatcher: () => () => false },
    'next/server': { NextResponse: { next: () => 'continue' } },
    'next-intl/middleware': { default: () => () => 'localized' },
    '@/i18n/routing': { routing: { locales: ['cs', 'en'] } },
    '@/lib/countries': countries,
    '@/lib/seo/landing-routes': { LANDING_LOCALES: ['cs', 'en'], LANDING_SLUGS: [], isCsOnlyPath: () => false },
    '@/lib/seo/consolidations': { consolidationDestination: () => null },
    '@/lib/auth/return-to': { safeAuthReturnTo: () => '/dashboard' },
  })
  assert.equal(middleware({ nextUrl: { pathname: '/api/health' } }, {}), 'continue')
  assert.equal(clerkCalls, 0)
  for (const pathname of ['/api/health/private', '/api/invoices', '/api/health-check']) {
    assert.throws(() => middleware({ nextUrl: { pathname } }, {}), /Clerk unavailable/)
  }
  assert.equal(clerkCalls, 3)
})

test('Dependency checks use concurrent read-only requests, discard payloads and support sending-only Resend keys', async () => {
  const requests = []
  const { checkDependencies } = compile('src/lib/health.ts', {}, { fetch: async (url, init) => {
    requests.push({ url, ...init })
    if (url.includes('resend.com')) return Response.json({ name: 'restricted_api_key', message: 'sensitive provider text' }, { status: 401 })
    return new Response(null, { status: 200, headers: { 'content-range': '*/0' } })
  } })
  const result = await checkDependencies()
  assert.equal(result.status, 'ok')
  assert.equal(result.checks.email.status, 'restricted')
  assert.equal(requests.length, 6)
  assert(requests.every(request => ['GET', 'HEAD'].includes(request.method)))
  assert(requests.every(request => request.cache === 'no-store' && request.redirect === 'error' && request.signal))
  assert.equal(requests.find(request => request.url.includes('supabase.co')).method, 'HEAD')
  assert.match(requests.find(request => request.url.includes('supabase.co')).url, /select=id&limit=0$/)
  const queues = requests.filter(request => request.url.includes('_outbox'))
  assert.equal(queues.length, 2)
  for (const queue of queues) {
    const query = new URL(queue.url).searchParams
    assert.equal(queue.method, 'HEAD')
    assert.equal(queue.headers.Prefer, 'count=exact')
    assert.equal(query.get('limit'), '0')
    assert.equal(query.get('select'), 'id')
    assert.match(query.get('or'), /^\(status.in.\(failed,uncertain\),and\(status.in.\(pending,sending\),created_at.lt./)
    const cutoff = query.get('or').match(/created_at.lt.([^)]*)/)[1]
    assert(Math.abs(Date.now() - new Date(cutoff).getTime() - 30 * 60 * 1000) < 2000)
  }
  assert.equal(result.checks.invoiceEmailQueue.count, 0)
  assert.equal(result.checks.reminderQueue.count, 0)
  assert(!JSON.stringify(result).includes('sensitive provider text'))
  assert(!JSON.stringify(result).includes('fixture'))
})

test('Dependency failures, inactive email keys and missing configuration return degraded status without leaking errors', async () => {
  for (const outcome of ['exception', 'inactive', 'missing']) {
    let requests = 0
    const { checkDependencies } = compile('src/lib/health.ts', {}, {
      process: { env: outcome === 'missing' ? {} : env },
      fetch: async url => { requests++; if (outcome === 'exception') throw new Error('database credentials and customer data'); return Response.json({ name: 'restricted_api_key', message: 'inactive private key' }, { status: url.includes('resend.com') ? 403 : 200 }) },
    })
    const result = await checkDependencies()
    assert.equal(result.status, 'degraded')
    assert(!JSON.stringify(result).includes('private'))
    assert(!JSON.stringify(result).includes('credentials'))
    if (outcome === 'missing') assert.equal(requests, 0)
    if (outcome === 'inactive') assert.equal(result.checks.email.status, 'unavailable')
  }
})

test('Health response stays bounded even when all dependency transports ignore abort', async () => {
  const signals = []
  const { checkDependencies } = compile('src/lib/health.ts', {}, { fetch: (_url, init) => { signals.push(init.signal); return new Promise(() => {}) } })
  const result = await Promise.race([checkDependencies(15), new Promise((_, reject) => setTimeout(() => reject(new Error('Health timeout did not bound the request')), 1000))])
  assert.equal(signals.length, 6)
  assert(signals.every(signal => signal.aborted))
  assert.equal(result.status, 'degraded')
  assert(Object.values(result.checks).every(check => check.status === 'timeout'))
})

test('Delivery health fails for dead letters, stalled work, missing queue migrations and absent/malformed counts', async () => {
  for (const outcome of ['backlog', 'missing-table', 'missing-count', 'malformed-count', 'unsafe-count']) {
    const { checkDependencies } = compile('src/lib/health.ts', {}, { fetch: async url => {
      const queue = url.includes('_outbox')
      const headers = { 'content-range': queue && outcome === 'backlog' ? '*/3' : queue && outcome === 'malformed-count' ? '*/NaN' : queue && outcome === 'unsafe-count' ? '*/99999999999999999999' : '*/0' }
      if (queue && outcome === 'missing-count') delete headers['content-range']
      return new Response(null, { status: queue && outcome === 'missing-table' ? 404 : 200, headers })
    } })
    const result = await checkDependencies()
    assert.equal(result.status, 'degraded')
    for (const name of ['invoiceEmailQueue', 'reminderQueue']) {
      assert.equal(result.checks[name].status, outcome === 'backlog' ? 'backlog' : 'unavailable')
      assert.equal(result.checks[name].count, outcome === 'backlog' ? 3 : undefined)
    }
    assert(!JSON.stringify(result).includes('recipient'))
    assert(!JSON.stringify(result).includes('payload'))
  }
})

test('Health returns 503 and structured dependency events when a provider is unavailable', async () => {
  const events = []
  const route = compile('src/app/api/health/route.ts', {
    'next/server': { NextResponse: { json: (body, init) => Response.json(body, init) } },
    '@/lib/health': { checkDependencies: async () => ({ status: 'degraded', checks: { database: { status: 'timeout', durationMs: 4000 }, authentication: { status: 'ok', durationMs: 10 } } }) },
    '@/lib/runtime-log': { logRuntimeError: event => events.push(JSON.parse(JSON.stringify(event))) },
  })
  const response = await route.GET(new Request('https://fakturo.test/api/health', { headers: { authorization: `Bearer ${env.HEALTHCHECK_SECRET}` } }))
  assert.equal(response.status, 503)
  assert.deepEqual(events, [{ source: 'dependency', area: 'database', code: 'DEPENDENCY_UNAVAILABLE' }])
})

test('Recovery screens render all supported locales without providers or exposing the exception', () => {
  const copy = compile('src/lib/error-recovery.ts')
  const { ErrorRecovery } = compile('src/components/ErrorRecovery.tsx', { '@/lib/error-recovery': copy })
  const { jsx } = require('react/jsx-runtime')
  for (const [locale, text] of Object.entries(copy.recoveryCopy)) {
    const markup = renderToStaticMarkup(jsx(ErrorRecovery, { reset() {}, locale, error: new Error('secret customer data') }))
    assert(markup.includes(`lang="${locale}"`))
    assert(markup.includes(text.title))
    assert(markup.includes(text.retry))
    assert(!markup.includes('secret customer data'))
    assert.equal(copy.recoveryLocale(locale === 'cs' ? '/dashboard' : `/${locale}/dashboard`), locale)
    assert.equal(copy.recoveryHome(locale), locale === 'cs' ? '/' : `/${locale}`)
  }
  assert.equal(copy.recoveryLocale('/unknown/dashboard'), 'cs')
  for (const file of ['src/app/error.tsx', 'src/app/global-error.tsx']) {
    const boundary = compile(file, { '@/components/ErrorRecovery': { ErrorRecovery } }).default
    const markup = renderToStaticMarkup(jsx(boundary, { reset() {}, error: new Error('session ticket') }))
    assert(markup.startsWith('<html lang="cs"><head></head><body'))
    assert(!markup.includes('session ticket'))
  }
})

test('Recovery retry calls Next reset and reload uses a full page navigation', () => {
  let resets = 0, reloads = 0
  const copy = compile('src/lib/error-recovery.ts')
  const { ErrorRecovery } = compile('src/components/ErrorRecovery.tsx', {
    '@/lib/error-recovery': copy,
    react: { useState: value => [value, () => {}], useEffect() {} },
  }, { window: { location: { reload: () => { reloads++ } } } })
  const tree = ErrorRecovery({ reset: () => { resets++ } })
  const buttons = []
  function visit(element) {
    if (!element || typeof element !== 'object') return
    if (element.type === 'button') buttons.push(element)
    for (const child of [element.props?.children].flat()) visit(child)
  }
  visit(tree)
  assert.equal(buttons.length, 2)
  buttons[0].props.onClick()
  buttons[1].props.onClick()
  assert.equal(resets, 1)
  assert.equal(reloads, 1)
})
