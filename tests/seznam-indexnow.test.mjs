import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import nextConfig from '../next.config.mjs'
import { ENDPOINT, SITE, PREFLIGHT_USER_AGENT, notifySeznam, publicUrl, selectedUrls, sitemapUrls, verifyPage } from '../scripts/lib/seznam-indexnow.mjs'

const key = '0123456789abcdef0123456789abcdef'
const home = `${SITE}/`
const article = `${SITE}/blog/jak-vystavit-fakturu`
const xml = (...urls) => `<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(url => `<url><loc>${url}</loc></url>`).join('')}</urlset>`
const html = (url, extra = '') => `<html><head><link rel="canonical" href="${url}">${extra}</head><body>Fakturo</body></html>`
const response = (text, headers = {}) => new Response(text, { headers: { 'content-type': 'text/html', ...headers } })

test('search crawlers and preflight receive head metadata without changing Next defaults or browser streaming', () => {
  const require = createRequire(import.meta.url)
  const { HTML_LIMITED_BOT_UA_RE } = require('next/dist/shared/lib/router/utils/html-bots')
  const configured = nextConfig.htmlLimitedBots
  assert.ok(configured.source.includes(HTML_LIMITED_BOT_UA_RE.source))
  assert.equal(configured.flags, HTML_LIMITED_BOT_UA_RE.flags)
  for (const agent of ['Googlebot', 'Mozilla/5.0 (Linux; Android 6.0.1) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', 'SeznamBot/4.0', 'seznambot', PREFLIGHT_USER_AGENT, 'Bingbot/2.0', 'Twitterbot', 'Slackbot', 'Google-InspectionTool', 'Chrome-Lighthouse']) assert.equal(configured.test(agent), true, agent)
  for (const agent of ['Mozilla/5.0 Chrome/153.0.0.0 Safari/537.36', 'undici']) assert.equal(configured.test(agent), false, agent)
})

function fakeNetwork(overrides = {}) {
  const calls = []
  const fetcher = async (url, init) => {
    calls.push({ url, init })
    assert.equal(init.redirect, 'manual')
    assert.ok(init.signal instanceof AbortSignal)
    if (url !== ENDPOINT) assert.equal(init.headers['User-Agent'], PREFLIGHT_USER_AGENT)
    if (overrides[url]) return overrides[url]()
    if (url === `${SITE}/sitemap.xml`) return response(xml(home, article))
    if (url === `${SITE}/${key}.txt`) return response(key, { 'content-type': 'text/plain' })
    if (url === home || url === article) return response(html(url))
    if (url === ENDPOINT) return response('OK')
    throw new Error('Unexpected URL')
  }
  return { fetcher, calls }
}

test('Only exact canonical public Fakturo HTTPS URLs are accepted before fetching', async () => {
  for (const input of [
    'https://other.example/', 'http://fakturo.online/', 'https://www.fakturo.online/',
    'https://name:password@fakturo.online/', 'https://fakturo.online:443/',
    `${home}?token=private`, `${home}#private`, `${home}a/../`, `${home}\\evil`, `${home}\n`,
    `${SITE}/dashboard`, `${SITE}/en/checkout`, `${SITE}/api/stripe/create-checkout`, `${SITE}/f/private-token`,
  ]) {
    assert.throws(() => publicUrl(input))
    const network = fakeNetwork()
    await assert.rejects(notifySeznam({ urls: [input], key, fetcher: network.fetcher }))
    assert.equal(network.calls.length, 0)
  }
  assert.equal(publicUrl(article), article)
})

test('Selection requires sitemap membership, deduplicates and caps the input', () => {
  const sitemap = sitemapUrls(xml(home, article))
  assert.deepEqual(selectedUrls([home, home, article], sitemap), [home, article])
  assert.throws(() => selectedUrls([`${SITE}/dashboard`], sitemap))
  assert.throws(() => selectedUrls([], sitemap))
  assert.throws(() => selectedUrls(Array(10_001).fill(home), sitemap))
  for (const invalid of ['<html>Error</html>', xml(home, home), '<!DOCTYPE urlset><urlset></urlset>', '<urlset><url><loc>https://other.example/</loc></url></urlset>']) assert.throws(() => sitemapUrls(invalid))
})

test('Default dry run reads only sitemap and never contacts Seznam or page/key endpoints', async () => {
  const network = fakeNetwork()
  const result = await notifySeznam({ urls: [home, home], key, fetcher: network.fetcher })
  assert.equal(result.mode, 'dry-run')
  assert.deepEqual(result.urls, [home])
  assert.deepEqual(network.calls.map(call => call.url), [`${SITE}/sitemap.xml`])
})

test('Submission validates exact deployed key and every page before one fixed-host POST', async () => {
  const network = fakeNetwork()
  const result = await notifySeznam({ urls: [home, article], key, submit: true, fetcher: network.fetcher })
  assert.equal(result.status, 200)
  assert.match(result.message, /Nejde o potvrzení indexace/)
  assert.deepEqual(network.calls.map(call => call.url), [`${SITE}/sitemap.xml`, `${SITE}/${key}.txt`, home, article, ENDPOINT])
  const request = network.calls.at(-1).init
  assert.equal(request.method, 'POST')
  assert.deepEqual(JSON.parse(request.body), { host: 'fakturo.online', key, keyLocation: `${SITE}/${key}.txt`, urlList: [home, article] })
})

test('Any noindex, non-HTML or missing/foreign canonical page fails before submission', async () => {
  for (const [page, headers] of [
    [html(article, '<meta name="robots" content="noindex, follow">'), {}],
    [html(article, "<meta content='none' name='SeznamBot'>"), {}],
    [html(article), { 'x-robots-tag': 'noindex' }],
    [html(article), { 'content-type': 'text/plain' }],
    [html(home), {}],
    ['<html><head></head></html>', {}],
    [html(article, `<link rel="canonical" href="${home}">`), {}],
  ]) {
    const network = fakeNetwork({ [article]: () => response(page, headers) })
    await assert.rejects(notifySeznam({ urls: [home, article], key, submit: true, fetcher: network.fetcher }))
    assert.ok(!network.calls.some(call => call.url === ENDPOINT))
  }
  verifyPage(article, html(article), new Headers({ 'content-type': 'text/html' }))
  // The deployed homepage emits the equivalent origin URL without a trailing slash.
  verifyPage(home, html(SITE), new Headers({ 'content-type': 'text/html' }))
})

test('Redirects, provider failures, oversized responses and mismatched/BOM key fail closed', async () => {
  for (const override of [
    { [`${SITE}/sitemap.xml`]: () => new Response(null, { status: 302, headers: { location: 'https://other.example/' } }) },
    { [`${SITE}/sitemap.xml`]: () => response('x'.repeat(2_000_001)) },
    { [`${SITE}/${key}.txt`]: () => response(`${key}\n`) },
    { [`${SITE}/${key}.txt`]: () => response(`\uFEFF${key}`) },
    { [article]: () => new Response('Error', { status: 503 }) },
    { [article]: () => { throw new Error('Timed out') } },
  ]) {
    const network = fakeNetwork(override)
    await assert.rejects(notifySeznam({ urls: [article], key, submit: true, fetcher: network.fetcher }))
    assert.ok(!network.calls.some(call => call.url === ENDPOINT))
  }
})

test('A 202 is pending validation and 429 never triggers an automatic retry', async () => {
  const pending = fakeNetwork({ [ENDPOINT]: () => new Response('Accepted', { status: 202 }) })
  const result = await notifySeznam({ urls: [home], key, submit: true, fetcher: pending.fetcher })
  assert.equal(result.status, 202)
  assert.match(result.message, /čeká na dokončení/)
  const limited = fakeNetwork({ [ENDPOINT]: () => new Response('Rate limited', { status: 429 }) })
  await assert.rejects(notifySeznam({ urls: [home], key, submit: true, fetcher: limited.fetcher }), /HTTP 429/)
  assert.equal(limited.calls.filter(call => call.url === ENDPOINT).length, 1)
})

test('The dedicated public ownership file has one matching UTF-8 key without BOM or trailing newline', () => {
  const files = fs.readdirSync('public').filter(name => /^[a-f0-9]{32}\.txt$/.test(name))
  assert.equal(files.length, 1)
  assert.equal(fs.readFileSync(`public/${files[0]}`, 'utf8'), files[0].slice(0, -4))
})
