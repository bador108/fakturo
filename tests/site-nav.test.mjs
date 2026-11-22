import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import ts from 'typescript'
import nextConfig from '../next.config.mjs'
import { blogRouteSlugs } from '../scripts/blog-route-manifest.mjs'

function load(file) {
  const module = { exports: {} }
  const source = ts.transpileModule(fs.readFileSync(path.resolve(file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  vm.runInNewContext(source, { module, exports: module.exports })
  return module.exports
}

const nav = load('src/lib/site-nav.ts')
const consolidations = load('src/lib/seo/consolidations.ts')
const cs = JSON.parse(fs.readFileSync('src/i18n/messages/cs.json', 'utf8'))
const en = JSON.parse(fs.readFileSync('src/i18n/messages/en.json', 'utf8'))
const LOCALES = ['cs', 'en', 'de', 'fr', 'es', 'it', 'pl', 'nl', 'pt', 'sk']

function pageExists(href) {
  if (href === '/') return true
  const parts = href.split('/').filter(Boolean)
  if (parts[0] === 'blog' && parts[1]) return blogRouteSlugs.includes(parts[1])
  return fs.existsSync(path.join('src/app/[locale]/(public)', parts[0], 'page.tsx'))
}

test('Every navbar and footer link points to an existing Fakturo page', () => {
  for (const [id, item] of Object.entries(nav.NAV_ITEMS)) {
    assert.ok(item.href.startsWith('/') && !item.href.includes('#'), `${id}: ${item.href}`)
    assert.ok(pageExists(item.href), `${id}: stránka ${item.href} neexistuje`)
  }
})

test('Navbar and footer never link to a redirected URL', async () => {
  const redirected = new Set(Object.keys(consolidations.PATH_CONSOLIDATIONS))
  for (const slug of consolidations.REDIRECTED_BLOG_SLUGS) redirected.add(`/blog/${slug}`)
  for (const rule of await nextConfig.redirects()) redirected.add(rule.source)
  for (const [id, item] of Object.entries(nav.NAV_ITEMS)) {
    assert.ok(!redirected.has(item.href), `${id}: ${item.href} je přesměrování`)
  }
})

test('Every link has a Czech and English title and description', () => {
  for (const id of Object.keys(nav.NAV_ITEMS)) {
    if (id === 'pricing') { assert.ok(cs.nav.pricing && en.nav.pricing); continue }
    // Česky mají všechny, anglicky jen odkazy, které existují i v angličtině (zbytek je jen česky).
    const langs = nav.NAV_ITEMS[id].scope === 'cs' ? [['cs', cs]] : [['cs', cs], ['en', en]]
    for (const [lang, messages] of langs) {
      const entry = messages.nav.items[id]
      assert.ok(entry?.title && entry?.desc, `${lang}: nav.items.${id}`)
    }
  }
  for (const key of ['features', 'menuAudience', 'menuResources', 'openMenu', 'closeMenu', 'mainLabel']) {
    assert.ok(cs.nav[key] && en.nav[key], key)
  }
  for (const key of ['features', 'colAudience', 'colResources', 'colCompany', 'ctaTitle', 'ctaText', 'ctaGenerator', 'ctaSignUp']) {
    assert.ok(cs.footer[key] && en.footer[key], key)
  }
})

test('Navbar structure: dropdowns in Czech, only existing pages in other languages', () => {
  const csNav = nav.resolveNav('cs')
  assert.deepEqual([...csNav.map(e => e.id)], ['features', 'audience', 'pricing', 'resources'])
  assert.deepEqual([...csNav.filter(e => e.kind === 'menu').map(e => e.id)], ['features', 'audience', 'resources'])
  for (const locale of LOCALES) {
    for (const entry of nav.resolveNav(locale)) {
      const ids = entry.kind === 'menu' ? entry.items : [entry.id]
      if (entry.kind === 'menu') assert.ok(entry.items.length >= 2, `${locale}: menu ${entry.id} má jednu položku`)
      for (const id of ids) {
        const { href, scope } = nav.NAV_ITEMS[id]
        if (scope === 'cs') assert.equal(locale, 'cs', `${locale}: ${href}`)
        if (scope === 'landing') assert.ok(['cs', 'en'].includes(locale), `${locale}: ${href}`)
      }
    }
    assert.ok(nav.resolveNav(locale).some(e => e.id === 'pricing'), `${locale}: chybí ceník`)
    for (const col of nav.resolveFooter(locale)) assert.ok(col.items.length > 0)
  }
  assert.ok(!nav.resolveNav('de').some(e => e.id === 'audience'))
})

test('Navbar is keyboard accessible: aria-expanded, aria-controls, Escape, arrows', () => {
  const source = fs.readFileSync('src/components/layout/SiteNav.tsx', 'utf8')
  assert.ok(source.includes('aria-expanded={open}'))
  assert.ok(source.includes('aria-expanded={mobileOpen}'))
  assert.ok(source.includes('aria-controls'))
  assert.ok(source.includes("'Escape'"))
  assert.ok(source.includes("'ArrowDown'") && source.includes("'ArrowUp'"))
  assert.ok(source.includes('aria-label={t(\'mainLabel\')}'))
})

test('Faktík docks at the edge on the generator and the generator header leaves room for it', () => {
  const widget = fs.readFileSync('src/components/BotcraftWidget.tsx', 'utf8')
  assert.ok(widget.includes("page === 'faktura-online-zdarma'"), 'skutečná adresa generátoru musí zapnout přichycení')
  const generator = fs.readFileSync('src/components/generator/InvoiceGenerator.tsx', 'utf8')
  assert.ok(/pr-12 sm:px-4/.test(generator), 'hlavička generátoru nechává vpravo místo pro Faktíka')
})

test('Navbar B: floating pill darkens and narrows on scroll, CTA inverts, no emoji icon', () => {
  const source = fs.readFileSync('src/components/layout/SiteNav.tsx', 'utf8')
  assert.ok(source.includes('data-nav="b"'))
  assert.ok(source.includes('data-scrolled={compact || undefined}'))
  assert.ok(source.includes("window.scrollY > 24"))
  assert.ok(source.includes("background: '#fff'") && source.includes('color: C.primary'), 'scrolled CTA is green on white')
  assert.ok(source.includes('<Menu') && source.includes('<X '), 'hamburger uses an icon, not a character')
  assert.doesNotMatch(source, /[☰✕❌]/)
  assert.ok(source.includes('aria-expanded={mobileOpen}'))
  assert.ok(source.includes("prefers-reduced-motion") || fs.readFileSync('src/app/globals.css', 'utf8').includes('prefers-reduced-motion'))
})
