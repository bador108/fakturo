import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { createRequire, registerHooks } from 'node:module'
import ts from 'typescript'
import { blogRouteSlugs } from '../scripts/blog-route-manifest.mjs'

// Regrese z 306a763: s cookie fakturo_locale=en vznikala smyčka /en -> /en/en -> /en/en/en…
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
const routing = { locales: countries.LOCALES, defaultLocale: 'cs', localePrefix: 'as-needed', localeDetection: false, localeCookie: false, alternateLinks: false }
const intl = createIntlMiddleware(routing)
// Přihlášený uživatel, aby app routy (/dashboard…) prošly přes Clerk až do localize().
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

const HUMAN = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1'
const GOOGLEBOT = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'
const doublePrefix = new RegExp(`^/(${countries.LOCALES.join('|')})/(${countries.LOCALES.join('|')})(/|$)`)

// Sleduje přesměrování se stejnou cookie jako prohlížeč (max. 5 skoků).
async function follow(pathname, cookie, ua = HUMAN) {
  const hops = []
  let url = `https://fakturo.test${pathname}`
  for (let i = 0; i < 5; i++) {
    const headers = { 'user-agent': ua }
    if (cookie) headers.cookie = cookie
    const response = await middleware(new NextRequest(url, { headers }), {})
    const location = response?.headers.get('location')
    if (!location || response.status < 300 || response.status >= 400) return { hops, final: new URL(url).pathname }
    hops.push([response.status, new URL(location).pathname])
    url = location
  }
  return { hops, final: null }
}

const paths = [
  '/', '/cenik', '/generator', '/faktura-online-zdarma', '/faktury-online', '/vystavit-fakturu-online',
  '/blog', '/blog/vzor-faktury', '/kalkulacka-dph', '/jak-pisu-navody', '/alternativa-k-fakturoidu', '/generator-qr-platby', '/f/token-fixture', '/dashboard', '/invoices/inv-fixture', '/settings',
  '/en', '/en/', '/en/cenik', '/en/faktura-online-zdarma', '/en/blog/vzor-faktury', '/en/jak-pisu-navody', '/en/dashboard', '/en/invoices/inv-fixture',
  '/de', '/de/cenik', '/de/faktura-online-zdarma', '/de/blog/vzor-faktury', '/de/dashboard', '/sk/cenik',
]
const cookies = ['fakturo_locale=en', 'fakturo_country=DE', 'fakturo_country=US', 'fakturo_locale=de', 'fakturo_country=CZ', 'fakturo_locale=cs']

test('Locale cookies never cause a redirect loop or a double locale prefix', async () => {
  for (const cookie of cookies) {
    for (const pathname of paths) {
      const { hops, final } = await follow(pathname, cookie)
      const label = `${cookie} ${pathname} -> ${JSON.stringify(hops)}`
      assert.notEqual(final, null, label)
      assert.ok(hops.length <= 1, label)
      assert.doesNotMatch(final, doublePrefix, label)
    }
  }
})

test('Already prefixed locale URLs are served as requested, without a cookie redirect', async () => {
  const cases = {
    'fakturo_locale=en': ['/en', '/en/', '/en/cenik', '/en/faktura-online-zdarma', '/en/dashboard', '/en/invoices/inv-fixture', '/de', '/de/cenik', '/de/dashboard'],
    'fakturo_country=DE': ['/de', '/de/cenik', '/de/dashboard', '/en', '/en/cenik', '/en/faktura-online-zdarma'],
    'fakturo_country=US': ['/en', '/en/cenik', '/en/faktura-online-zdarma', '/en/dashboard'],
  }
  for (const [cookie, list] of Object.entries(cases)) {
    for (const pathname of list) {
      const { hops } = await follow(pathname, cookie)
      assert.deepEqual(hops, [], `${cookie} ${pathname}`)
    }
  }
})

test('Unprefixed URLs get exactly one redirect to the preferred locale; Czech guides and /f/ stay', async () => {
  const expected = [
    ['fakturo_locale=en', '/', [[307, '/en']]],
    ['fakturo_locale=en', '/cenik', [[307, '/en/cenik']]],
    ['fakturo_locale=en', '/faktura-online-zdarma', [[307, '/en/faktura-online-zdarma']]],
    ['fakturo_locale=en', '/dashboard', [[307, '/en/dashboard']]],
    ['fakturo_country=US', '/cenik', [[307, '/en/cenik']]],
    ['fakturo_country=DE', '/', [[307, '/de']]],
    ['fakturo_country=DE', '/cenik', [[307, '/de/cenik']]],
    ['fakturo_country=DE', '/faktura-online-zdarma', []],
    ['fakturo_country=DE', '/de/faktura-online-zdarma', [[301, '/en/faktura-online-zdarma']]],
    ['fakturo_country=DE', '/de/blog/vzor-faktury', [[301, '/blog/vzor-faktury']]],
    ['fakturo_locale=en', '/en/blog/vzor-faktury', [[301, '/blog/vzor-faktury']]],
    ['fakturo_locale=en', '/en/jak-pisu-navody', [[301, '/jak-pisu-navody']]],
    ['fakturo_locale=en', '/en/alternativa-k-fakturoidu', [[301, '/alternativa-k-fakturoidu']]],
    ['fakturo_locale=en', '/en/generator-qr-platby', [[301, '/generator-qr-platby']]],
    ['fakturo_locale=cs', '/cenik', []],
    ['fakturo_country=CZ', '/', []],
  ]
  for (const cookie of ['fakturo_locale=en', 'fakturo_country=DE', 'fakturo_country=US']) {
    for (const pathname of ['/blog', '/blog/vzor-faktury', '/kalkulacka-dph', '/jak-pisu-navody', '/alternativa-k-fakturoidu', '/generator-qr-platby', '/f/token-fixture']) expected.push([cookie, pathname, []])
  }
  for (const [cookie, pathname, hops] of expected) {
    assert.deepEqual((await follow(pathname, cookie)).hops, hops, `${cookie} ${pathname}`)
  }
})

test('Without preference cookies every public URL is served as requested, for people and crawlers alike', async () => {
  for (const ua of [HUMAN, GOOGLEBOT]) {
    for (const pathname of ['/', '/cenik', '/faktura-online-zdarma', '/en', '/en/cenik', '/blog/vzor-faktury', '/kalkulacka-dph']) {
      assert.deepEqual((await follow(pathname, undefined, ua)).hops, [], `${ua} ${pathname}`)
    }
    assert.deepEqual((await follow('/cs', undefined, ua)).hops, [[308, '/']])
    assert.deepEqual((await follow('/cs/cenik', undefined, ua)).hops, [[308, '/cenik']])
  }
})

test('Locale routing never depends on the User-Agent (no cloaking): same request, same response', async () => {
  for (const cookie of [undefined, 'fakturo_locale=en', 'fakturo_country=DE', 'fakturo_country=US']) {
    for (const pathname of ['/', '/cenik', '/faktura-online-zdarma', '/generator', '/en', '/en/cenik', '/blog/vzor-faktury', '/cs/cenik']) {
      const human = await follow(pathname, cookie, HUMAN)
      const bot = await follow(pathname, cookie, GOOGLEBOT)
      assert.deepEqual(bot, human, `${cookie} ${pathname}`)
    }
  }
})

test('Accept-Language en-US without cookies never redirects a public canonical URL (US visitor, crawler)', async () => {
  const { CS_ONLY_PATHS } = load('src/lib/seo/cs-only-paths.ts')
  const { REDIRECTED_BLOG_SLUGS } = load('src/lib/seo/consolidations.ts')
  const publicPaths = [
    '/', '/faktura-online-zdarma', '/funkce', '/cenik', '/pravidelne-fakturace', '/o-nas', '/kontakt', '/gdpr', '/obchodni-podminky',
    '/en', '/en/faktura-online-zdarma', '/en/funkce', '/en/cenik', '/en/pravidelne-fakturace', '/en/o-nas', '/en/kontakt', '/en/gdpr', '/en/obchodni-podminky',
    '/blog', ...CS_ONLY_PATHS,
    ...blogRouteSlugs.filter(slug => !REDIRECTED_BLOG_SLUGS.includes(slug)).map(slug => `/blog/${slug}`),
  ]
  for (const ua of [HUMAN, GOOGLEBOT]) {
    for (const pathname of publicPaths) {
      const headers = { 'user-agent': ua, 'accept-language': 'en-US,en;q=0.9', 'x-vercel-ip-country': 'US' }
      const response = await middleware(new NextRequest(`https://fakturo.test${pathname}`, { headers }), {})
      const status = response?.status ?? 200
      assert.ok(status < 300 || status >= 400, `${ua} ${pathname} -> ${status} ${response?.headers.get('location')}`)
    }
  }
})
