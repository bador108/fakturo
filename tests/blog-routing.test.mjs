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
const { unstable_doesMiddlewareMatch: matchesMiddleware } = require('next/experimental/testing/server')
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

function fixture(inject = true) {
  const calls = { intl: 0, clerk: 0 }
  const intl = createIntlMiddleware(routing)
  const module = load('src/middleware.ts', {
    '@clerk/nextjs/server': {
      clerkMiddleware: () => () => { calls.clerk++; return NextResponse.next() },
      createRouteMatcher: patterns => request => patterns.some(pattern => new RegExp(`^${pattern.replace(/:locale\(([^)]+)\)/g, '($1)')}$`).test(request.nextUrl.pathname)),
    },
    'next/server': { NextResponse },
    'next-intl/middleware': { __esModule: true, default: () => request => { calls.intl++; return intl(request) } },
    '@/i18n/routing': { routing },
    '@/lib/countries': countries,
  }, inject ? { __FAKTURO_BLOG_SLUGS__: blogRouteSlugs } : {})
  return { ...module, calls }
}

test('Build-time blog identifiers agree with every registered post and its canonical filename', () => {
  const { posts, redirectedPosts } = load('src/lib/blog/index.ts')
  const published = posts.map(post => post.slug)
  const retired = redirectedPosts.map(post => post.slug)
  assert.equal(new Set(published).size, published.length)
  // Sloučené články mají soubor kvůli historii, ale web je 301 přesměruje a neuvádí.
  assert.deepEqual([...published, ...retired].sort(), blogRouteSlugs)
  for (const slug of retired) assert.ok(!published.includes(slug), slug)
  for (const slug of blogRouteSlugs) {
    const values = Object.values(load(`src/lib/blog/posts/${slug}.ts`))
    const post = values.find(value => value && typeof value === 'object' && 'slug' in value)
    assert.equal(post?.slug, slug, `Filename and post slug agree: ${slug}`)
  }
  const config = nextConfig.webpack({ resolve: { alias: {} }, plugins: [] }, {
    webpack: { DefinePlugin: class { constructor(definitions) { this.definitions = definitions } } },
  })
  const definition = config.plugins.find(plugin => plugin.definitions?.__FAKTURO_BLOG_SLUGS__)
  assert.deepEqual(JSON.parse(definition.definitions.__FAKTURO_BLOG_SLUGS__), blogRouteSlugs)
})

test('Unknown Czech blog slugs use the response-only 404 destination without reflecting paths or query tokens', () => {
  for (const slug of ['missing-fixture', 'missing.json', 'VZOR-FAKTURY', '%E0%A4', '%3Cscript%3E', 'vzor-faktury%2Fchild']) {
    for (const method of ['GET', 'HEAD']) {
      const { default: middleware, calls } = fixture()
      const request = new NextRequest(`https://fakturo.test/blog/${slug}?token=private-fixture`, { method })
      const response = middleware(request, {})
      assert.equal(response.headers.get('location'), null)
      assert.equal(response.headers.get('x-middleware-rewrite'), 'https://fakturo.test/cs/__missing-blog-post')
      assert.equal(calls.intl, 0)
      assert.equal(calls.clerk, 0)
    }
  }
})

test('Default-locale /cs prefix redirects permanently to the unprefixed URL', () => {
  const { default: middleware, calls } = fixture()
  const cases = [
    ['/cs', '/'],
    ['/cs/', '/'],
    ['/cs/cenik', '/cenik'],
    ['/cs/cenik?ref=audit', '/cenik?ref=audit'],
    ['/cs/blog/missing-fixture?token=private-fixture', '/blog/missing-fixture?token=private-fixture'],
    ['/cs/blog/vzor-faktury', '/blog/vzor-faktury'],
  ]
  for (const [from, to] of cases) {
    const response = middleware(new NextRequest(`https://fakturo.test${from}`), {})
    assert.equal(response.status, 308, from)
    assert.equal(response.headers.get('x-middleware-rewrite'), null, from)
    assert.equal(response.headers.get('location'), `https://fakturo.test${to}`, from)
  }
  assert.equal(calls.intl, 0)
  assert.equal(calls.clerk, 0)
})

test('All published slugs, encoded valid slugs and trailing slashes retain existing locale routing', () => {
  const { default: middleware, calls } = fixture()
  const redirected = new Set(['faktura-online-zdarma-srovnani-2026', 'faktura-excel-word', 'co-je-faktura'])
  for (const slug of [...blogRouteSlugs.filter(slug => !redirected.has(slug)), '%76zor-faktury']) {
    for (const suffix of ['', '/']) {
      for (const prefix of ['', '/cs']) {
        const response = middleware(new NextRequest(`https://fakturo.test${prefix}/blog/${slug}${suffix}`), {})
        const destination = response.headers.get('location') ?? response.headers.get('x-middleware-rewrite')
        assert.ok(destination?.includes('/blog/'))
        assert.ok(!destination.includes('__missing-blog-post'))
      }
    }
  }
  assert.ok(calls.intl > 0)
  assert.equal(calls.clerk, 0)
})

test('Foreign-language blog addresses keep their Czech redirect before unknown-slug handling', () => {
  const { default: middleware, calls } = fixture()
  for (const locale of countries.LOCALES.filter(value => value !== 'cs')) {
    for (const slug of ['missing-fixture', 'missing.json', 'vzor-faktury']) {
      const response = middleware(new NextRequest(`https://fakturo.test/${locale}/blog/${slug}`), {})
      assert.equal(response.status, 301)
      assert.equal(response.headers.get('location'), `https://fakturo.test/blog/${slug}`)
      assert.equal(response.headers.get('x-middleware-rewrite'), null)
    }
  }
  assert.equal(calls.intl, 0)
  assert.equal(calls.clerk, 0)
})

test('Matcher includes single file-like blog slugs while public downloads and framework assets stay outside middleware', () => {
  const { config } = fixture()
  for (const prefix of ['', ...countries.LOCALES.map(locale => `/${locale}`)]) {
    assert.equal(matchesMiddleware({ config, nextConfig: {}, url: `https://fakturo.test${prefix}/blog/missing.json` }), true)
  }
  for (const pathname of ['/blog/vzory/vzor-faktura-neplatce-dph.pdf', '/blog/vzory/vzor-faktura-platce-dph.pdf', '/blog/vzory/vzor-zalohova-faktura.pdf', '/_next/static/chunk.js', '/_vercel/insights/script.js', '/logo.png']) {
    assert.equal(matchesMiddleware({ config, nextConfig: {}, url: `https://fakturo.test${pathname}` }), false)
  }
})

test('The manifest guard does not change unrelated routes or fail outside the Next bundler', () => {
  const { default: middleware } = fixture()
  for (const pathname of ['/', '/en', '/faktura-online-zdarma', '/blog', '/blog/vzory/example.pdf', '/cenik']) {
    const response = middleware(new NextRequest(`https://fakturo.test${pathname}`), {})
    assert.ok(!response.headers.get('x-middleware-rewrite')?.includes('__missing-blog-post'))
  }
  const unbundled = fixture(false)
  const response = unbundled.default(new NextRequest('https://fakturo.test/blog/vzor-faktury'), {})
  assert.equal(response.headers.get('x-middleware-rewrite'), 'https://fakturo.test/cs/blog/vzor-faktury')
})


test('Published posts have a 2–3 sentence answer above the first H2; redirected posts do not', () => {
  const { posts, redirectedPosts } = load('src/lib/blog/index.ts')
  const sentences = text => text.trim().split(/(?<!\d)(?<!odst)(?<!písm)\.\s+/).filter(Boolean)
  for (const post of posts) {
    assert.equal(typeof post.answer, 'string', post.slug)
    const count = sentences(post.answer).length
    assert.ok(count >= 2 && count <= 3, `${post.slug} has ${count} sentences`)
    const firstHeading = post.blocks.find(block => block.t === 'h2')
    assert.ok(firstHeading, post.slug)
  }
  for (const post of redirectedPosts) {
    assert.equal(post.answer, undefined, post.slug)
  }
  const page = fs.readFileSync('src/app/[locale]/(public)/blog/[slug]/page.tsx', 'utf8')
  assert.match(page, /post\.answer/)
  assert.match(page, /<h1[\s\S]*\{post\.title\}[\s\S]*post\.answer[\s\S]*<PostToc blocks=\{post\.blocks\} \/>[\s\S]*<PostBody blocks=\{post\.blocks\} \/>/)
})
