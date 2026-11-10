import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'

function load() {
  const module = { exports: {} }
  const code = ts.transpileModule(fs.readFileSync('src/lib/seo/landing-pages.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  const routes = { LANDING_LOCALES: ['cs', 'en'], LANDING_SLUGS: ['faktury-online', 'faktura-online-zdarma', 'vystavit-fakturu-online'] }
  vm.runInNewContext(code, { module, exports: module.exports, require: n => (n === './landing-routes' ? routes : {}) })
  return module.exports.LANDINGS
}
const L = load()
const text = c => JSON.stringify(c)
const cz = /[áčďéěíňóřšťúůýž]/i

test('cs metadata a H1 dle SEO mapy', () => {
  assert.equal(L['vystavit-fakturu-online'].cs.title, 'Jak vystavit fakturu online: postup krok za krokem | Fakturo')
  assert.equal(L['faktury-online'].cs.heading, 'Faktury online: přehled faktur a plateb')
  assert.equal(L['faktura-online-zdarma'].cs.heading, 'Faktura online zdarma s QR platbou')
  const titles = Object.values(L).map(p => p.cs.title)
  assert.equal(new Set(titles).size, titles.length)
})

test('free landing: přímý vstup do generátoru, přesné Free limity, QR jen s IBAN', () => {
  const t = text(L['faktura-online-zdarma'].cs)
  assert.match(t, /\(\/generator\)/)
  assert.match(t, /až 5 klientů/)
  assert.doesNotMatch(t, /Neomezení klienti/)
  assert.doesNotMatch(t, /QR platba v obou variantách/)
  assert.match(t, /platný IBAN, PDF obsahuje i QR/)
  assert.doesNotMatch(t, /#/)
})

test('faktury-online: ruční výpis, Pro funkce označené, žádné přímé napojení banky', () => {
  const t = text(L['faktury-online'].cs)
  assert.match(t, /V plánu Pro: pravidelné faktury a upomínky/)
  assert.match(t, /nahraješ ručně/)
  assert.match(t, /přímo nepřipojuje/)
})

test('odkazy z upravených stránek míří jen na existující cs cesty', () => {
  const allowed = ['/generator', '/vystavit-fakturu-online', '/cenik', '/pravidelne-fakturace']
  for (const slug of Object.keys(L)) for (const [, href] of text(L[slug].cs).matchAll(/\]\((\/[^)]*)\)/g)) {
    if (href.startsWith('/blog/')) assert.ok(fs.existsSync(`src/lib/blog/posts/${href.slice(6)}.ts`), href)
    else assert.ok(allowed.includes(href), href)
  }
})

test('EN obsah zůstává bez češtiny', () => {
  for (const slug of Object.keys(L)) assert.doesNotMatch(text(L[slug].en), cz, slug)
})
