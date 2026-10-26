import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { createRequire } from 'node:module'
import ts from 'typescript'

const require = createRequire(import.meta.url)
const cache = new Map()
function load(file, mocks = {}) {
  const filename = path.resolve(file)
  if (!Object.keys(mocks).length && cache.has(filename)) return cache.get(filename)
  const module = { exports: {} }
  const source = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true },
  }).outputText
  const resolve = name => {
    if (name in mocks) return mocks[name]
    if (name.startsWith('@/')) return load(`src/${name.slice(2)}.ts`)
    if (name.endsWith('.json')) return JSON.parse(fs.readFileSync(path.resolve(path.dirname(filename), name), 'utf8'))
    return require(name)
  }
  vm.runInNewContext(source, { module, exports: module.exports, require: resolve, Response, console }, { filename })
  if (!Object.keys(mocks).length) cache.set(filename, module.exports)
  return module.exports
}

const route = load('src/app/[locale]/[...rest]/route.ts')
const { loadMessages } = load('src/i18n/messages.ts')
const { LOCALES } = load('src/lib/countries.ts')
const context = (locale, rest = ['missing']) => ({ params: Promise.resolve({ locale, rest }) })

test('Unknown-route GET returns explicit localized 404 without rendering the app or redirecting', async () => {
  for (const locale of LOCALES) {
    const response = await route.GET(new Request(`https://fakturo.test/${locale}/missing`), context(locale))
    const html = await response.text()
    const text = (await loadMessages(locale)).notFound
    const prefix = locale === 'cs' ? '' : `/${locale}`
    assert.equal(response.status, 404)
    assert.equal(response.headers.get('content-type'), 'text/html; charset=utf-8')
    assert.equal(response.headers.get('content-language'), locale)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    assert.equal(response.headers.get('x-robots-tag'), 'noindex, nofollow')
    assert.equal(response.headers.get('location'), null)
    assert.ok(html.startsWith('<!doctype html>'))
    assert.ok(html.includes(`<html lang="${locale}">`))
    assert.ok(html.includes(`<title>${text.metaTitle}</title>`))
    assert.ok(html.includes(`href="${prefix || '/'}"`))
    assert.ok(html.includes(`href="${prefix}/dashboard"`))
    assert.ok(html.includes(`href="${prefix}/cenik"`))
    assert.equal((html.match(/<h1>/g) ?? []).length, 1)
    assert.doesNotMatch(html, /<script|clerk|googletagmanager|NEXT_REDIRECT/i)
  }
})

test('Unknown-route HEAD has the same status and headers with no body', async () => {
  const request = new Request('https://fakturo.test/en/missing', { method: 'HEAD' })
  const head = await route.HEAD(request, context('en'))
  const get = await route.GET(new Request(request.url), context('en'))
  assert.equal(head.status, 404)
  assert.deepEqual([...head.headers], [...get.headers])
  assert.equal(await head.text(), '')
})

test('Machine paths and hostile path/query inputs do not enter HTML or link targets', async () => {
  const request = new Request('https://fakturo.test/.well-known/missing.json?token=private-token')
  for (const locale of ['.well-known', 'unknown', '"><script>alert(1)</script>']) {
    const response = await route.GET(request, context(locale, ['missing.json', '<img src=x onerror=alert(1)>']))
    const html = await response.text()
    assert.equal(response.status, 404)
    assert.equal(response.headers.get('content-language'), 'cs')
    assert.ok(html.includes('href="/"'))
    assert.doesNotMatch(html, /private-token|missing\.json|onerror|<script|\.well-known/)
  }
})

test('All localized response text is escaped before HTML serialization', async () => {
  const message = '</title><script>alert("unsafe")</script>&'
  const notFound = Object.fromEntries(Object.keys((await loadMessages('cs')).notFound).map(key => [key, message]))
  const { notFoundResponse } = load('src/lib/seo/not-found-response.ts', {
    '@/i18n/messages': { loadMessages: async () => ({ notFound }) },
  })
  const html = await (await notFoundResponse('cs')).text()
  assert.doesNotMatch(html, /<script>/)
  assert.match(html, /&lt;\/title&gt;&lt;script&gt;alert\(&quot;unsafe&quot;\)&lt;\/script&gt;&amp;/)
})
