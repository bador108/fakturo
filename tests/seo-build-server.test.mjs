import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import net from 'node:net'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'

// Indexovatelnost proti skutečnému produkčnímu buildu (next start na localhostu, ne proti produkci).
// Spouští se po `node scripts/build-ci.mjs` (npm run test:seo-build). Stejné placeholdery jako build-ci.
const require = createRequire(import.meta.url)
const SITE = 'https://fakturo.online'
const CHROME_US = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const GOOGLEBOT = 'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.6778.204 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'

let server
let base
let sitemapUrls = []
const pages = new Map()

function freePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer().once('error', reject).listen(0, () => {
      const { port } = probe.address()
      probe.close(() => resolve(port))
    })
  })
}

async function get(pathname, headers = {}) {
  const response = await fetch(`${base}${pathname}`, { redirect: 'manual', headers: { 'user-agent': CHROME_US, 'accept-language': 'en-US,en;q=0.9', ...headers } })
  return { status: response.status, headers: response.headers, body: await response.text() }
}

const local = url => url.replace(SITE, '') || '/'
const headOf = html => html.split('</head>')[0]
const attr = (html, re) => [...html.matchAll(re)].map(match => match[1])

before(async () => {
  assert.ok(fs.existsSync('.next/BUILD_ID'), 'Chybí produkční build. Nejdřív spusť node scripts/build-ci.mjs.')
  const port = await freePort()
  base = `http://127.0.0.1:${port}`
  server = spawn(process.execPath, [require.resolve('next/dist/bin/next'), 'start', '-p', String(port)], {
    stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true,
    env: {
      ...process.env, NODE_ENV: 'production', NEXT_TELEMETRY_DISABLED: '1',
      NEXT_PUBLIC_APP_URL: 'https://fakturo-ci.example', NEXT_PUBLIC_SUPABASE_URL: 'https://fakturo-ci.supabase.co',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'ci-placeholder', SUPABASE_SERVICE_ROLE_KEY: 'ci-placeholder',
      NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: 'pk_test_ZmFrdHVyby1jaS5jbGVyay5hY2NvdW50cy5kZXYk', CLERK_SECRET_KEY: 'sk_test_ci_placeholder',
      STRIPE_SECRET_KEY: 'sk_test_ci_placeholder', STRIPE_WEBHOOK_SECRET: 'whsec_ci_placeholder', RESEND_API_KEY: 're_ci_placeholder',
    },
  })
  let log = ''
  server.stdout.on('data', chunk => { log += chunk })
  server.stderr.on('data', chunk => { log += chunk })
  const deadline = Date.now() + 90_000
  for (;;) {
    try { if ((await fetch(`${base}/robots.txt`)).ok) break } catch {}
    if (server.exitCode !== null || Date.now() > deadline) throw new Error(`next start nenaběhl:\n${log}`)
    await new Promise(resolve => setTimeout(resolve, 500))
  }
  const sitemap = await get('/sitemap.xml')
  assert.equal(sitemap.status, 200)
  sitemapUrls = attr(sitemap.body, /<loc>([^<]+)<\/loc>/g)
  for (const url of sitemapUrls) pages.set(url, await get(local(url)))
})

after(() => { server?.kill() })

test('sitemap.xml is valid XML with only absolute, unique fakturo.online URLs', async () => {
  const { status, headers, body } = await get('/sitemap.xml')
  assert.equal(status, 200)
  assert.match(headers.get('content-type') ?? '', /^application\/xml/)
  assert.ok(body.startsWith('<?xml version="1.0" encoding="UTF-8"?>'))
  assert.match(body, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9"/)
  assert.equal((body.match(/<url>/g) ?? []).length, (body.match(/<\/url>/g) ?? []).length)
  assert.ok(sitemapUrls.length > 40, `sitemap má jen ${sitemapUrls.length} URL`)
  assert.equal(new Set(sitemapUrls).size, sitemapUrls.length)
  for (const url of sitemapUrls) assert.match(url, /^https:\/\/fakturo\.online(\/[a-z0-9-]+)*$/, url)
  for (const date of attr(body, /<lastmod>([^<]+)<\/lastmod>/g)) {
    assert.match(date, /^\d{4}-\d{2}-\d{2}$/)
    assert.ok(new Date(date) <= new Date(), `lastmod v budoucnosti: ${date}`)
  }
})

test('robots.txt is reachable, points to the sitemap and blocks no sitemap URL', async () => {
  const { status, body } = await get('/robots.txt')
  assert.equal(status, 200)
  assert.match(body, /Sitemap: https:\/\/fakturo\.online\/sitemap\.xml/)
  const disallow = attr(body, /^Disallow: (.+)$/gm).map(rule => rule.trim())
  for (const url of [...sitemapUrls, `${SITE}/sitemap.xml`]) {
    const pathname = new URL(url).pathname
    for (const rule of disallow) assert.ok(!pathname.startsWith(rule), `${pathname} blokuje ${rule}`)
  }
})

test('Every sitemap URL returns 200 without redirect for a US visitor (Accept-Language en-US, no cookies)', () => {
  for (const [url, page] of pages) {
    assert.equal(page.status, 200, `${url} -> ${page.status} ${page.headers.get('location') ?? ''}`)
    assert.equal(page.headers.get('location'), null, url)
  }
})

test('Sitemap pages are indexable: no noindex in meta robots or X-Robots-Tag', () => {
  for (const [url, page] of pages) {
    assert.doesNotMatch(page.headers.get('x-robots-tag') ?? '', /noindex/i, url)
    for (const robots of attr(page.body, /<meta name="robots" content="([^"]+)"/g)) assert.doesNotMatch(robots, /noindex/i, url)
  }
})

test('Canonical equals the sitemap URL and title, description and canonical are in <head> for every User-Agent', async () => {
  for (const [url, page] of pages) {
    const head = headOf(page.body)
    assert.deepEqual(attr(head, /<link rel="canonical" href="([^"]+)"/g), [url], `${url} canonical`)
    assert.match(head, /<title>[^<]+<\/title>/, `${url} title`)
    assert.match(head, /<meta name="description" content="[^"]+"/, `${url} description`)
  }
  // Stejná URL = stejné HTML hlavičky pro člověka i Googlebota (žádné rozdíly podle User-Agenta).
  for (const url of [`${SITE}/cenik`, `${SITE}/blog/vzor-faktury`, `${SITE}/en/cenik`, `${SITE}/kalkulacka-dph`]) {
    const bot = await get(local(url), { 'user-agent': GOOGLEBOT, 'accept-language': '' })
    const human = pages.get(url)
    assert.equal(bot.status, 200, url)
    const meta = html => [attr(headOf(html), /<link rel="canonical" href="([^"]+)"/g), attr(headOf(html), /<title>([^<]*)<\/title>/g), attr(headOf(html), /<meta name="robots" content="([^"]+)"/g), attr(headOf(html), /hrefLang="([^"]+)" href="([^"]+)"/g)]
    assert.deepEqual(meta(bot.body), meta(human.body), url)
  }
})

test('Public pages are served prerendered (cacheable), not as private, no-store dynamic renders', () => {
  for (const [url, page] of pages) {
    assert.doesNotMatch(page.headers.get('cache-control') ?? '', /no-store|private/, `${url}: ${page.headers.get('cache-control')}`)
  }
})

test('hreflang links are absolute, reciprocal, include x-default and only point to sitemap URLs', () => {
  for (const [url, page] of pages) {
    const links = [...headOf(page.body).matchAll(/<link rel="alternate" hrefLang="([^"]+)" href="([^"]+)"/g)].map(match => [match[1], match[2]])
    if (!links.length) continue
    const map = Object.fromEntries(links)
    assert.ok(map['x-default'], `${url} x-default`)
    assert.ok(Object.values(map).includes(url), `${url} odkazuje sám na sebe`)
    for (const [lang, href] of links) {
      assert.match(href, /^https:\/\/fakturo\.online/, `${url} ${lang}`)
      assert.ok(pages.has(href), `${url} hreflang ${lang} -> ${href} není v sitemapě`)
      const back = [...headOf(pages.get(href).body).matchAll(/<link rel="alternate" hrefLang="([^"]+)" href="([^"]+)"/g)].map(match => match[2])
      assert.ok(back.includes(url), `${href} neodkazuje zpět na ${url}`)
    }
  }
})

test('JSON-LD parses and every @id reference resolves to a node on the same page', () => {
  for (const [url, page] of pages) {
    const ids = new Set()
    const refs = new Set()
    for (const raw of attr(page.body, /<script type="application\/ld\+json">(.*?)<\/script>/gs)) {
      const walk = node => {
        if (Array.isArray(node)) return node.forEach(walk)
        if (!node || typeof node !== 'object') return
        if (node['@id']) (Object.keys(node).length === 1 ? refs : ids).add(node['@id'])
        Object.values(node).forEach(walk)
      }
      walk(JSON.parse(raw))
    }
    for (const ref of refs) assert.ok(ids.has(ref), `${url}: @id ${ref} nemá na stránce entitu`)
  }
})

