import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { createRequire, registerHooks } from 'node:module'
import ts from 'typescript'
import nextConfig from '../next.config.mjs'
import { blogRouteSlugs } from '../scripts/blog-route-manifest.mjs'

const require = createRequire(import.meta.url)
const { NextRequest, NextResponse } = require('next/server')
const resolution = registerHooks({ resolve(specifier, context, next) { return next(specifier === 'next/server' ? 'next/server.js' : specifier, context) } })
const createIntlMiddleware = require('next-intl/middleware').default
resolution.deregister()

function load(file, mocks = {}, globals = {}) {
  const filename = path.resolve(file)
  const module = { exports: {} }
  const source = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true },
  }).outputText
  vm.runInNewContext(source, {
    module, exports: module.exports, URL, URLSearchParams, console,
    require: name => {
      if (Object.hasOwn(mocks, name)) return mocks[name]
      if (name.startsWith('@/')) return load(`src/${name.slice(2)}.ts`)
      if (name.startsWith('.')) return load(`${path.resolve(path.dirname(filename), name)}.ts`)
      return require(name)
    }, ...globals,
  }, { filename })
  return module.exports
}

const countries = load('src/lib/countries.ts')
const { PATH_CONSOLIDATIONS, consolidationDestination, configRedirects, OTHER_LOCALES } = load('src/lib/seo/consolidations.ts')
const routing = { locales: countries.LOCALES, defaultLocale: 'cs', localePrefix: 'as-needed', localeDetection: false, localeCookie: false, alternateLinks: false }
const intl = createIntlMiddleware(routing)
const middleware = load('src/middleware.ts', {
  '@clerk/nextjs/server': {
    clerkMiddleware: handler => (req, ev) => { const auth = async () => ({ userId: 'user_fixture' }); auth.protect = async () => {}; return handler(auth, req, ev) },
    createRouteMatcher: patterns => request => patterns.some(pattern => new RegExp(`^${pattern.replace(/:locale\(([^)]+)\)/g, '($1)')}$`).test(request.nextUrl.pathname)),
  },
  'next/server': { NextResponse },
  'next-intl/middleware': { __esModule: true, default: () => request => intl(request) },
  '@/i18n/routing': { routing },
  '@/lib/countries': countries,
}, { __FAKTURO_BLOG_SLUGS__: blogRouteSlugs }).default

const GOOGLEBOT = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'

function expectedCases() {
  const cases = []
  for (const bare of Object.keys(PATH_CONSOLIDATIONS)) {
    cases.push([bare, consolidationDestination(bare)])
    cases.push([`/cs${bare}`, consolidationDestination(`/cs${bare}`)])
    for (const locale of OTHER_LOCALES) {
      cases.push([`/${locale}${bare}`, consolidationDestination(`/${locale}${bare}`)])
    }
  }
  cases.push(['/generator?neplatce=1', '/faktura-online-zdarma?neplatce=1'])
  return cases
}

async function hop(pathnameAndQuery, ua = GOOGLEBOT) {
  const response = await middleware(new NextRequest(`https://fakturo.test${pathnameAndQuery}`, { headers: { 'user-agent': ua } }), {})
  const location = response?.headers.get('location')
  if (!location || response.status < 300 || response.status >= 400) return null
  const url = new URL(location)
  return { status: response.status, dest: `${url.pathname}${url.search}` }
}

async function follow(pathnameAndQuery, ua = GOOGLEBOT) {
  const hops = []
  let current = pathnameAndQuery
  for (let i = 0; i < 5; i++) {
    const step = await hop(current, ua)
    if (!step) return { hops, final: current }
    hops.push([step.status, step.dest])
    current = step.dest
  }
  return { hops, final: null }
}

test('next.config redirects match the shared consolidation map', async () => {
  const fromConfig = await nextConfig.redirects()
  assert.equal(JSON.stringify(fromConfig), JSON.stringify(configRedirects()))
})

test('Every retired URL and alias returns 301 or 308 in exactly one hop to its final URL', async () => {
  for (const [from, to] of expectedCases()) {
    const { hops, final } = await follow(from)
    assert.equal(hops.length, 1, `${from} hops ${JSON.stringify(hops)}`)
    assert.ok(hops[0][0] === 301 || hops[0][0] === 308, `${from} status ${hops[0][0]}`)
    assert.equal(hops[0][1], to, from)
    assert.equal(final, to, from)
  }
})

test('Final URLs are not themselves redirected', async () => {
  const finals = new Set(expectedCases().map(([, to]) => to.split('?')[0]))
  for (const dest of finals) {
    const { hops, final } = await follow(dest)
    assert.deepEqual(hops, [], dest)
    assert.equal(final, dest, dest)
  }
})

test('Static redirects step aside for a saved language so the middleware answers in one hop', async () => {
  const rules = await nextConfig.redirects()
  for (const rule of rules.filter(r => !r.source.startsWith('/:locale') && !r.source.startsWith('/cs/'))) {
    assert.equal(JSON.stringify(rule.missing), JSON.stringify([{ type: 'cookie', key: 'fakturo_locale' }]), rule.source)
  }
  for (const rule of rules.filter(r => r.source.startsWith('/:locale') || r.source.startsWith('/cs/'))) assert.equal(rule.missing, undefined, rule.source)
  const human = 'Mozilla/5.0 (X11; Linux x86_64) Chrome/130.0 Safari/537.36'
  for (const [from, to] of [
    ['/generator', '/en/faktura-online-zdarma'],
    ['/faktura-online', '/en/faktura-online-zdarma'],
    ['/faktury-online', '/en'],
    ['/blog/co-je-faktura', '/blog/nalezitosti-faktury'],
  ]) {
    const response = await middleware(new NextRequest(`https://fakturo.test${from}`, { headers: { 'user-agent': human, cookie: 'fakturo_locale=en' } }), {})
    assert.equal(response.status, 301, from)
    assert.equal(new URL(response.headers.get('location')).pathname, to, from)
  }
})
