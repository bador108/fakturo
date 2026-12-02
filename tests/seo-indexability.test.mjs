import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import ts from 'typescript'

// Zdrojové pojistky indexace (audit 2. 12. 2026). Ověření na hotovém buildu je v seo-build-server.test.mjs.

function load(file, globals = {}) {
  const filename = path.resolve(file)
  const module = { exports: {} }
  const source = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true },
  }).outputText
  vm.runInNewContext(source, {
    module, exports: module.exports, URL, console,
    require: name => (name.startsWith('@/') ? load(`src/${name.slice(2)}.ts`) : name.startsWith('.') ? load(`${path.resolve(path.dirname(filename), name)}.ts`) : {}),
    ...globals,
  }, { filename })
  return module.exports
}

const read = file => fs.readFileSync(file, 'utf8')
function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name)
    return entry.isDirectory() ? walk(full) : /\.(tsx?|mjs)$/.test(entry.name) ? [full] : []
  })
}

test('Public layout sets the request locale itself, so public pages stay prerendered (not private, no-store)', () => {
  const layout = read('src/app/[locale]/(public)/layout.tsx')
  assert.match(layout, /setRequestLocale\(locale\)/)
  // setRequestLocale musí proběhnout dřív, než IntlScope zavolá getMessages().
  assert.ok(layout.indexOf('setRequestLocale(locale)') < layout.indexOf('<IntlScope'), 'setRequestLocale before IntlScope')
  for (const file of walk('src/app/[locale]/(public)').filter(file => /page\.tsx$/.test(file))) {
    assert.doesNotMatch(read(file), /export const dynamic = 'force-dynamic'|from 'next\/headers'/, file)
  }
})

test('Middleware and locale routing never branch on the User-Agent', () => {
  for (const file of ['src/middleware.ts', 'src/lib/seo/consolidations.ts', 'src/i18n/routing.ts']) {
    const source = read(file)
    assert.doesNotMatch(source, /get\(\s*['"]user-agent['"]|userAgent|isCrawler|isSeoCrawler|Googlebot|bingbot|SeznamBot|GPTBot/i, file)
  }
  const routing = read('src/i18n/routing.ts')
  assert.match(routing, /localeDetection: false/, 'no Accept-Language detection')
})

test('Structured data on public pages never points at an Organization node that is not on the page', () => {
  const files = [...walk('src/app/[locale]/(public)'), ...walk('src/components/seo')]
  for (const file of files) {
    const source = read(file)
    assert.doesNotMatch(source, /(provider|mainEntity|publisher):\s*\{\s*'@id':/, `${file}: use organizationRef() or organizationJsonLd()`)
    assert.doesNotMatch(source, /'@id':\s*'https:\/\/fakturo\.online\/#organization'\s*\}/, file)
  }
  const { organizationRef, organizationJsonLd, ORGANIZATION_ID, softwareApplicationJsonLd } = load('src/lib/seo/product.ts')
  const ref = organizationRef()
  assert.equal(ref['@type'], 'Organization')
  assert.equal(ref['@id'], ORGANIZATION_ID)
  assert.equal(ref.name, organizationJsonLd().name)
  assert.equal(ref.url, organizationJsonLd().url)
  assert.deepEqual(softwareApplicationJsonLd({ locale: 'cs' }).provider, ref)
})

test('robots.txt allows every public page and the sitemap; only app, auth and API paths are blocked', () => {
  const { default: robots } = load('src/app/robots.ts')
  const result = robots()
  assert.equal(result.sitemap, 'https://fakturo.online/sitemap.xml')
  assert.equal(result.rules.userAgent, '*')
  assert.equal(result.rules.allow, '/')
  const { CS_ONLY_PATHS } = load('src/lib/seo/cs-only-paths.ts')
  const publicPaths = ['/', '/en', '/faktura-online-zdarma', '/funkce', '/cenik', '/pravidelne-fakturace', '/o-nas', '/kontakt', '/gdpr', '/obchodni-podminky', '/blog', '/blog/vzor-faktury', '/sitemap.xml', '/llms.txt', ...CS_ONLY_PATHS]
  for (const pathname of [...publicPaths, ...publicPaths.map(p => `/en${p === '/' ? '' : p}`)]) {
    for (const rule of result.rules.disallow) {
      assert.ok(!(pathname === rule || pathname.startsWith(rule.endsWith('/') ? rule : `${rule}/`)), `${pathname} blocked by ${rule}`)
    }
  }
})

test('Middleware matcher skips files with an extension (sitemap.xml, robots.txt, manifest.webmanifest)', () => {
  const source = read('src/middleware.ts')
  const matcher = /matcher:\s*\[\s*'([^']+)'/.exec(source)[1].replace(/\\\\/g, '\\')
  const re = new RegExp(`^${matcher.replace('/((?!', '/(?!').replace(').*)', ').*')}$`)
  for (const file of ['/sitemap.xml', '/robots.txt', '/manifest.webmanifest', '/llms.txt']) assert.doesNotMatch(file, re, file)
  for (const page of ['/cenik', '/blog/vzor-faktury', '/en/cenik']) assert.match(page, re, page)
})
