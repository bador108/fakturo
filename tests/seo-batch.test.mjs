import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import ts from 'typescript'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)

function load(file, mocks = {}) {
  const filename = path.resolve(file)
  const module = { exports: {} }
  const source = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true, jsx: ts.JsxEmit.React },
  }).outputText
  vm.runInNewContext(source, {
    module, exports: module.exports,
    require: name => {
      if (Object.hasOwn(mocks, name)) return mocks[name]
      if (name.startsWith('@/')) return load(`src/${name.slice(2)}.ts`, mocks)
      if (name.startsWith('.')) return load(`${path.resolve(path.dirname(filename), name)}.ts`, mocks)
      return require(name)
    },
  }, { filename })
  return module.exports
}

test('Organization schema uses published operator data and no invented street address', () => {
  const { organizationJsonLd, personJsonLd, OPERATOR_NAME, OPERATOR_ICO } = load('src/lib/seo/product.ts')
  const org = organizationJsonLd()
  assert.equal(org['@type'], 'Organization')
  assert.equal(org.name, 'Fakturo')
  assert.equal(org.url, 'https://fakturo.online')
  assert.equal(org.legalName, OPERATOR_NAME)
  assert.equal(org.identifier.value, OPERATOR_ICO)
  assert.equal(org.founder.name, OPERATOR_NAME)
  assert.equal(JSON.stringify(org.sameAs), JSON.stringify(['https://www.tiktok.com/@fakturo.online']))
  assert.equal(org.address.addressCountry, 'CZ')
  assert.equal(org.address.streetAddress, undefined)
  const person = personJsonLd()
  assert.equal(person['@type'], 'Person')
  assert.equal(person.name, OPERATOR_NAME)
})

test('Breadcrumb homepage item has no trailing slash', () => {
  const { breadcrumbs } = load('src/components/seo/JsonLd.tsx', {
    '@/lib/seo/product': load('src/lib/seo/product.ts'),
  })
  const data = breadcrumbs([{ name: 'Ceník', path: '/cenik' }])
  assert.equal(data.itemListElement[0].item, 'https://fakturo.online')
  assert.equal(data.itemListElement[1].item, 'https://fakturo.online/cenik')
})


test('llms.txt uses pricing from code, a generated update date, and no redirected URLs', () => {
  const { PRICES } = load('src/lib/pricing.ts')
  const { OPERATOR_NAME, OPERATOR_ICO } = load('src/lib/seo/product.ts')
  const { PATH_CONSOLIDATIONS } = load('src/lib/seo/consolidations.ts')
  const source = fs.readFileSync('src/lib/seo/llms.ts', 'utf8')
  assert.match(source, /Aktualizováno \$\{llmsUpdatedOn\(\)\}/)
  assert.doesNotMatch(source, /Aktualizováno 17\. 11\. 2026/)
  assert.match(source, /OPERATOR_NAME/)
  assert.match(source, /OPERATOR_ICO/)
  assert.match(source, /addedIn/)
  for (const tier of ['free', 'start', 'pro']) {
    if (PRICES[tier].monthly === 0) continue
    assert.match(source, /\$\{p\.monthly\}/)
  }
  for (const pathName of Object.keys(PATH_CONSOLIDATIONS)) {
    assert.doesNotMatch(source, new RegExp(`\\(\\$\\{BASE\\}${pathName.replaceAll('/', '\\/')}\\)`), pathName)
    assert.doesNotMatch(source, new RegExp(`https://fakturo\.online${pathName.replaceAll('/', '\\/')}`), pathName)
  }
  assert.match(source, /Není to fakturo\.cz ani bulharské fakturo\.bg/)
  assert.ok(OPERATOR_NAME.length > 0)
  assert.ok(OPERATOR_ICO.length > 0)
})


test('Organization schema on public pages uses the same name and URL', () => {
  const sources = [
    'src/lib/seo/product.ts',
    'src/components/seo/JsonLd.tsx',
    'src/app/[locale]/page.tsx',
    'src/app/[locale]/(public)/blog/[slug]/page.tsx',
    'src/app/[locale]/(public)/cenik/page.tsx',
    'src/app/[locale]/(public)/funkce/page.tsx',
    'src/components/seo/ProductLanding.tsx',
  ]
  for (const file of sources) {
    const source = fs.readFileSync(file, 'utf8')
    if (file.endsWith('product.ts') || source.includes("'Organization'") || source.includes('organizationJsonLd')) {
      if (source.includes("'Organization'") || source.includes('"Organization"')) {
        assert.match(source, /organizationJsonLd\(/, `${file} must reuse organizationJsonLd() instead of an ad-hoc Organization`)
      }
    }
  }
  const blog = fs.readFileSync('src/app/[locale]/(public)/blog/[slug]/page.tsx', 'utf8')
  assert.match(blog, /publisher: organizationJsonLd\(\)/)
})

test('SoftwareApplication offers come from PRICES in lib/pricing', () => {
  const { PRICES } = load('src/lib/pricing.ts')
  const { planOffers, softwareApplicationJsonLd, SITE_URL, SOFTWARE_ID } = load('src/lib/seo/product.ts')
  const app = softwareApplicationJsonLd({ locale: 'cs', description: 'x' })
  assert.equal(app['@type'], 'SoftwareApplication')
  assert.equal(app.name, 'Fakturo')
  assert.equal(app['@id'], SOFTWARE_ID)
  assert.equal(app.url, SITE_URL)
  const offers = planOffers('cs')
  assert.equal(offers.length, 3)
  assert.deepEqual(app.offers, offers)
  for (const tier of ['free', 'start', 'pro']) {
    const offer = offers.find(item => item.name === PRICES[tier].name)
    assert.ok(offer, tier)
    assert.equal(offer['@type'], 'Offer')
    assert.equal(offer.price, String(PRICES[tier].monthly))
    assert.equal(offer.priceCurrency, 'CZK')
    assert.equal(offer.url, `${SITE_URL}/cenik`)
  }
  for (const file of [
    'src/app/[locale]/page.tsx',
    'src/app/[locale]/(public)/funkce/page.tsx',
    'src/app/[locale]/(public)/cenik/page.tsx',
    'src/components/seo/ProductLanding.tsx',
  ]) {
    assert.match(fs.readFileSync(file, 'utf8'), /softwareApplicationJsonLd\(/, file)
  }
})

test('FAQPage schema is emitted only next to a visible FAQ on the same page', () => {
  const root = 'src'
  const files = []
  const walk = dir => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const next = path.join(dir, entry.name)
      if (entry.isDirectory()) walk(next)
      else if (/\.(tsx|ts)$/.test(entry.name)) files.push(next)
    }
  }
  walk(root)
  const emitters = files.filter(file => {
    const source = fs.readFileSync(file, 'utf8')
    return /@type': 'FAQPage'|faqPage\(/.test(source)
  })
  const helper = path.normalize('src/components/seo/JsonLd.tsx')
  assert.ok(emitters.some(file => path.normalize(file) === helper), 'faqPage helper must exist')
  const pages = emitters.filter(file => path.normalize(file) !== helper)
  assert.ok(pages.length >= 5, `expected FAQ pages, got ${pages.join(', ')}`)
  const visible = source => (
    /faqPage\(/.test(source) && (
      /PostBody[\s\S]*faq/.test(source)
      || /\{FAQ\.map\(/.test(source)
      || /page\.faq\.map\(/.test(source)
      || /faqItems[\s\S]*faqPage|faqPage\(faqItems\)/.test(source)
      || /faq\.length > 0 && <JsonLd data=\{faqPage/.test(source)
    )
  ) || (/@type': 'FAQPage'/.test(source) && /function FAQ\(/.test(source) && /<FAQ \/>/.test(source))
  for (const file of pages) {
    const source = fs.readFileSync(file, 'utf8')
    assert.ok(visible(source), `${file} emits FAQPage but does not render a visible FAQ`)
  }
  const landing = fs.readFileSync('src/components/seo/ProductLanding.tsx', 'utf8')
  assert.match(landing, /faqItems\.length > 0 && <JsonLd data=\{faqPage\(faqItems\)\}/)
})

test('Generator landing has one H1 and one FAQPage with a single visible FAQ block', () => {
  const read = file => fs.readFileSync(file, 'utf8')
  const landing = read('src/components/seo/ProductLanding.tsx')
  assert.equal((landing.match(/<h1[\s>]/g) ?? []).length, 1, 'ProductLanding renders exactly one h1')
  assert.equal((landing.match(/<JsonLd data=\{faqPage\(/g) ?? []).length, 1, 'ProductLanding emits exactly one FAQPage')
  // Components rendered inside the landing must not add a second H1 or FAQPage.
  for (const file of [
    'src/components/generator/InvoiceGenerator.tsx',
    'src/components/generator/GeneratorGuideCs.tsx',
    'src/components/generator/GeneratorGuideEn.tsx',
    'src/components/generator/GeneratorOnLanding.tsx',
  ]) {
    const source = read(file)
    assert.doesNotMatch(source, /<h1[\s>]/, `${file} must not render an h1`)
    assert.doesNotMatch(source, /faqPage\(|FAQPage/, `${file} must not emit FAQPage`)
  }
  // The FAQ of the form page is rendered once: by the guide, not again by PostBody.
  // Stránka s formulářem vykresluje bloky přes GeneratorOnLanding (bez bloku FAQ), ostatní vstupní stránky přidávají FAQ na konec.
  assert.match(landing, /\{!hasForm && <PostBody blocks=\{\[\.\.\.content\.blocks, \{ t: 'faq'/)
  assert.match(landing, /<GeneratorOnLanding[^>]*>[\s\S]*?<PostBody blocks=\{content\.blocks\}/)
  // Merged FAQ has no repeated questions.
  const norm = q => q.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
  const landings = read('src/lib/seo/landing-pages.ts')
  const slug = landings.slice(landings.indexOf("'faktura-online-zdarma': {"))
  const questions = [...slug.matchAll(/faq: \[\[?'([^']+)'/g)].map(m => norm(m[1]))
  assert.ok(questions.length >= 1)
  for (const file of ['Cs', 'En']) {
    const guide = [...read(`src/components/generator/GeneratorGuide${file}.tsx`).matchAll(/^  \['([^']+)'/gm)].map(m => norm(m[1]))
    assert.equal(new Set(guide).size, guide.length)
    assert.equal(guide.some(q => questions.includes(q)), false, `${file} guide repeats a landing question`)
  }
})

test('Legal pages point hreflang x-default at the Czech version like the rest of the site', () => {
  for (const [dir, route] of [['gdpr', '/gdpr'], ['obchodni-podminky', '/obchodni-podminky']]) {
    const source = fs.readFileSync(`src/app/[locale]/(public)/${dir}/page.tsx`, 'utf8')
    assert.match(source, new RegExp(`'x-default': '${route}'`))
    assert.doesNotMatch(source, /'x-default': '\/en\//)
  }
})

test('Language switcher does not offer landing pages in languages that have none', async () => {
  const { languageSwitchHref } = load('src/lib/seo/landing-routes.ts')
  assert.equal(languageSwitchHref('de', '/faktura-online-zdarma', '?x=1#a'), '/')
  assert.equal(languageSwitchHref('sk', '/faktura-online-zdarma/'), '/')
  assert.equal(languageSwitchHref('en', '/faktura-online-zdarma', '?x=1'), '/faktura-online-zdarma?x=1')
  assert.equal(languageSwitchHref('cs', '/faktura-online-zdarma'), '/faktura-online-zdarma')
  assert.equal(languageSwitchHref('de', '/cenik', '#a'), '/cenik#a')
  assert.equal(languageSwitchHref('en', '/alternativa-k-fakturoidu'), '/')
  assert.equal(languageSwitchHref('de', '/generator-qr-platby', '?x=1'), '/')
  assert.equal(languageSwitchHref('cs', '/alternativa-k-fakturoidu'), '/alternativa-k-fakturoidu')
  assert.match(fs.readFileSync('src/components/i18n/useCountry.ts', 'utf8'), /languageSwitchHref\(target, pathname/)
})

test('llms.txt skips noindex articles and /cenik prints the annual prices in static HTML', () => {
  const llms = fs.readFileSync('src/lib/seo/llms.ts', 'utf8')
  assert.match(llms, /posts\.filter\(p => !p\.noindex\)/)
  assert.doesNotMatch(llms, /[^e]posts\.map\(/)
  const cenik = fs.readFileSync('src/app/[locale]/(public)/cenik/page.tsx', 'utf8')
  assert.match(cenik, /PRICES\.start\.annual/)
  assert.match(cenik, /PRICES\.pro\.annual/)
  const sitemap = fs.readFileSync('src/lib/seo/sitemap.ts', 'utf8')
  assert.match(sitemap, /\/cenik', locales: LOCALES, lastModified: PRICING_PAGE_MODIFIED/)
})

test('Page titles in search results stay within 60 characters', () => {
  const lengths = []
  // Slučované články (301 na jiný) se ve výsledcích nezobrazují, jejich titulek nehraje roli.
  const retired = ['co-je-faktura.ts', 'faktura-excel-word.ts', 'faktura-online-zdarma-srovnani-2026.ts', 'proforma-faktura.ts']
  for (const file of fs.readdirSync('src/lib/blog/posts').filter(f => !retired.includes(f))) {
    const match = fs.readFileSync(path.join('src/lib/blog/posts', file), 'utf8').match(/seoTitle: '([^']*)'/)
    if (match) lengths.push([file, match[1]])
  }
  assert.ok(lengths.length >= 30)
  for (const locale of ['cs', 'en']) {
    const messages = JSON.parse(fs.readFileSync(`src/i18n/messages/${locale}.json`, 'utf8'))
    for (const [key, value] of Object.entries(messages)) {
      if (value && typeof value === 'object' && typeof value.metaTitle === 'string') lengths.push([`${locale}:${key}`, value.metaTitle])
    }
  }
  const tooLong = lengths.filter(([, title]) => title.length > 60).map(([name, title]) => `${name} (${title.length}): ${title}`)
  assert.deepEqual(tooLong, [])
})
