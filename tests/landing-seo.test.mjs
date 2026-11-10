import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

// Redesign veřejné homepage a landing stránek nesmí rozbít SEO (H1, JSON-LD, canonical/hreflang),
// cíle tlačítek ani analytické eventy. GitHub Actions běží na Windows a soubory můžou mít CRLF,
// proto se konce řádků před kontrolou sjednotí.
const read = file => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n')
const home = read('src/app/[locale]/page.tsx')
const landing = read('src/components/seo/ProductLanding.tsx')
const authLinks = read('src/components/home/HomeAuthLinks.tsx')
const proof = read('src/components/home/InvoiceProof.tsx')
const LOCALES = ['cs', 'en', 'de', 'fr', 'es', 'it', 'pl', 'nl', 'pt', 'sk']
const messages = Object.fromEntries(LOCALES.map(l => [l, JSON.parse(read(`src/i18n/messages/${l}.json`))]))

test('Homepage keeps one H1 from the translated hero title', () => {
  assert.equal((home.match(/<h1[\s>]/g) || []).length, 1, 'exactly one H1')
  assert.match(home, /<h1 [^>]*>\s*\{t\('heroTitleA'\)\}<br \/>\{t\('heroTitleAccent'\)\}\{t\('heroTitleB'\)\}\s*<\/h1>/)
  assert.equal(messages.cs.home.heroTitleA, 'Online fakturace')
  assert.equal(messages.cs.home.heroTitleAccent, 'pro OSVČ a malé firmy')
})

test('Homepage keeps metadata, canonical and all JSON-LD blocks', () => {
  assert.match(home, /alternates: alternates\(locale, '\/'\)/, 'canonical + hreflang')
  assert.match(home, /title: t\('metaTitle'\),\s*description: t\('metaDescription'\)/)
  for (const type of ['Organization', 'WebSite', 'SoftwareApplication', 'FAQPage']) assert.match(home, new RegExp(`'@type': '${type}'`), type)
  assert.match(home, /jsonLd\(locale, key => t\(key as 'ldDescription'\), faq\)\.map\(\(ld, i\) => \(\s*<JsonLd key=\{i\} data=\{ld\} \/>/)
  assert.match(home, /featureList: FEATURES\.map/)
  assert.match(home, /offers: planOffers\(locale\)/)
})

test('Homepage keeps section headings, anchors and internal links', () => {
  for (const key of ['showcaseTitle', 'howTitle', 'featuresTitle', 'useCasesTitle', 'pricingTitle', 'faqTitle', 'ctaTitle']) assert.match(home, new RegExp(`t\\('${key}'\\)`), key)
  assert.match(home, /<h2 id=\{id\} style=\{h2Style\}>\{title\}<\/h2>/, 'section titles render as H2')
  for (const key of ['rowSpeedTitle', 'rowBankTitle', 'rowAutoTitle']) assert.match(home, new RegExp(`title=\\{t\\('${key}'\\)\\}`), key)
  assert.match(home, /<h3[^>]*>\{f\.title\}<\/h3>/, 'feature list items stay H3')
  assert.match(home, /<h3[^>]*>\{g\.title\}<\/h3>/, 'use cases stay H3')
  for (const id of ['funkce', 'srovnani', 'cenik', 'faq']) assert.match(home, new RegExp(`id="${id}"`), `#${id} anchor used by the navigation`)
  for (const href of ['/generator', '/funkce', '/cenik', '/o-nas', '/kontakt', '/blog/faktura-online-zdarma-srovnani-2026']) assert(home.includes(`href="${href}"`), href)
  assert.match(home, /href=\{FAKTUROID_PRICING\.url\}/)
  assert.match(home, /href=\{IDOKLAD_PRICING\.url\}/)
  assert.match(home, /<HomeGuidesCs \/>/)
  assert.match(home, /<ProductLinks locale=\{locale\} \/>/)
})

test('Homepage CTAs keep their targets and GA events', () => {
  assert.match(home, /<HeroAuthLinks [^>]*generatorLabel=\{t\('heroCta'\)\} accountLabel=\{t\('heroSecondary'\)\} dashboardLabel=\{t\('toDashboard'\)\} \/>/)
  assert.match(home, /<AuthLink style=\{ctaPrimaryStyle\} signedOutLabel=\{t\('ctaButton'\)\} signedInLabel=\{t\('toDashboard'\)\} \/>/)
  assert.match(home, /<PricingSection anchorId=\{null\} \/>/)
  assert.match(authLinks, /href=\{isSignedIn \? '\/dashboard' : '\/generator'\} onClick=\{\(\) => trackMarketingCta\(isSignedIn \? 'dashboard' : 'generator', 'hero', \{ locale \}\)\}/)
  assert.match(authLinks, /href=\{isSignedIn \? '\/generator' : '\/sign-up'\} onClick=\{\(\) => trackMarketingCta\(isSignedIn \? 'generator' : 'sign_up', 'hero', \{ locale \}\)\}/)
  assert.match(authLinks, /trackMarketingCta\(isSignedIn \? 'dashboard' : 'sign_up', 'footer', \{ locale \}\)/)
})

test('Mobile order stays hero, promo, then the invoice (PR #20)', () => {
  const hero = home.indexOf('<Hero />'), promo = home.indexOf("{locale === 'cs' && <ProMonthOffer />}"), mobileProof = home.indexOf('<section className="md:hidden"')
  assert(hero > 0 && promo > hero && mobileProof > promo, 'promo card stays right under the hero CTA on phones')
  assert.match(home, /<div className="hidden md:block md:order-1"><InvoiceProof \/><\/div>/)
})

test('No blurred blobs, glass or glow on the public pages', () => {
  for (const [name, src] of [['homepage', home], ['landing', landing], ['proof', proof], ['nav', read('src/components/layout/SiteNav.tsx')]]) {
    assert.doesNotMatch(src, /radial-gradient|filter: 'blur|backdrop-blur|blur-3xl/, `${name} has no blob/glass effects`)
  }
  assert.doesNotMatch(home, /<Reveal>/, 'sections are not faded in one by one')
})

test('Landing pages keep H1, breadcrumbs, JSON-LD, canonical and CTA targets', () => {
  assert.match(landing, /<h1 [^>]*>\{content\.heading\}<\/h1>/)
  assert.match(landing, /alternates: alternates\(locale, `\/\$\{slug\}`, LANDING_LOCALES\)/)
  assert.match(landing, /<JsonLd data=\{breadcrumbs\(/)
  assert.match(landing, /<JsonLd data=\{faqPage\(content\.faq\)\} \/>/)
  assert.match(landing, /'@type': 'SoftwareApplication'/)
  assert.match(landing, /<JsonLd data=\{howTo\(/)
  assert.match(landing, /href=\{path\(accountFirst \? '\/sign-up' : '\/generator'\)\}/)
  assert.match(landing, /href=\{path\(accountFirst \? '\/generator' : '\/sign-up'\)\}/)
  assert.match(landing, /href=\{path\('\/sign-up'\)\}/)
  for (const p of ["path('/funkce')", "path('/cenik')", 'href="/blog"']) assert(landing.includes(p), p)
  assert.match(landing, /<ProductLinks locale=\{locale\} exclude=\{slug\} \/>/)
})

test('Copy facts come from pricing.ts and every language has the new texts', () => {
  assert.match(home, /t\('pricingText', \{ start: czk\(PRICES\.start\.monthly\), pro: czk\(PRICES\.pro\.monthly\) \}\)/)
  for (const l of LOCALES) {
    const h = messages[l].home
    for (const key of ['proofCaption', 'proofQr', 'proofDue', 'proofToPay', 'pricingTitle', 'ctaText']) assert(h[key], `${l}: home.${key}`)
    assert.match(h.pricingText, /\{start\}[\s\S]*\{pro\}/, `${l}: prices are parameters, not typed numbers`)
    assert.doesNotMatch(h.pricingText, /\b(99|249|79|199)\b/, `${l}: no hardcoded prices`)
  }
})

// Majitel 10. 11. 2026: „nechci tam ty tečky a k tomu ten text“. Pod tlačítky v úvodu nesmí být řádek
// odrážek s tečkami, pod ukázkovou fakturou očíslované kroužky s poznámkami a na landingách zelené tečky.
test('No dot bullets or numbered markers on the homepage and landing pages', () => {
  const postBody = read('src/components/blog/PostBody.tsx')
  const pricing = read('src/components/PricingSection.tsx')
  assert.doesNotMatch(home, /heroBadges/, 'hero has no badge row under the CTAs')
  for (const l of LOCALES) {
    const h = messages[l].home
    for (const key of ['heroBadges', 'proofNoteAres', 'proofNoteQr', 'proofNotePdf']) assert.equal(h[key], undefined, `${l}: home.${key} removed`)
  }
  assert.doesNotMatch(proof, /function Marker|<Marker|<ol[\s>]/, 'invoice has no numbered circles or notes list')
  // Tečka jako odrážka: malý čtverec/kolečko 4–8 px v barvě značky před textem.
  const dotBullet = /width: [4-8], height: [4-8],[^}]*background: (C\.primary|FK\.accent)/
  for (const [name, src] of [['homepage', home], ['landing', landing], ['proof', proof]]) {
    assert.doesNotMatch(src, dotBullet, `${name} has no dot bullets`)
    assert.doesNotMatch(src, /'\s*·\s*'|>\s*·\s|·\{' '\}/, `${name} has no middle-dot separators in markup`)
  }
  assert.doesNotMatch(pricing, /·\{' '\}/, 'pricing has no middle-dot separator')
  assert.match(landing, /<PostBody blocks=[\s\S]*?faqTitle=\{[^}]*\} plainLists \/>/, 'landing lists render without dots')
  const plainUl = postBody.slice(postBody.indexOf("case 'ul':"), postBody.indexOf('return (', postBody.indexOf("case 'ul':") + 30))
  assert.match(plainUl, /if \(plainLists\)/)
  assert.doesNotMatch(plainUl, /borderRadius: 999/, 'plain list has no dot')
  const plainOl = postBody.slice(postBody.indexOf("case 'ol':"), postBody.indexOf("case 'quote':"))
  assert.match(plainOl, /if \(plainLists\)[\s\S]*?\{j \+ 1\}\.<\/span>/, 'landing steps use plain numbers')
})

test('Buttons on public pages give hover, press and focus feedback without lifting', () => {
  const css = read('src/app/globals.css')
  for (const rule of ['.fk-btn:active { transform: scale(0.98); }', '.fk-btn:focus-visible', '.fk-btn-primary:hover', '.fk-btn-secondary:hover', 'prefers-reduced-motion']) assert(css.includes(rule), rule)
  assert.doesNotMatch(authLinks, /hover:-translate-y/, 'hero buttons do not jump up on hover')
  assert.match(authLinks, /className=\{PRIMARY\} style=\{primaryStyle\}/)
  assert.match(landing, /className="fk-btn fk-btn-primary"/)
})
