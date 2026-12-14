import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

// Zdrojové pojistky technického SEO (10. 12. 2026). Ověření na hotovém buildu je v seo-build-server.test.mjs.
const read = file => fs.readFileSync(file, 'utf8')

test('blog index lists only indexable posts in cards, categories, JSON-LD and the count', () => {
  const page = read('src/app/[locale]/(public)/blog/page.tsx')
  assert.match(page, /const indexable = posts\.filter\(post => !post\.noindex\)/)
  assert.match(page, /itemListElement: indexable\.map\(/)
  assert.doesNotMatch(page, /itemListElement: posts\.map\(/)
  assert.match(page, /g\.posts\.filter\(post => !post\.noindex\)/)
  assert.match(page, /\{indexable\.length\} článků/)
})

test('generator does not render a second main inside the public layout main', () => {
  assert.doesNotMatch(read('src/components/generator/InvoiceGenerator.tsx'), /<\/?main[\s>]/)
  assert.match(read('src/app/[locale]/(public)/layout.tsx'), /<main>\{children\}<\/main>/)
})

test('homepage SoftwareApplication uses the shared defaults for operatingSystem and inLanguage', () => {
  const home = read('src/app/[locale]/page.tsx')
  const call = home.slice(home.indexOf('softwareApplicationJsonLd({'), home.indexOf('FAQPage'))
  assert.doesNotMatch(call, /operatingSystem|inLanguage/)
})

test('article og:article:author is the author page, not the site root', () => {
  const post = read('src/app/[locale]/(public)/blog/[slug]/page.tsx')
  assert.match(post, /authors: \[`\$\{BASE\}\/o-nas`\]/)
  assert.doesNotMatch(post, /authors: \[BASE\]/)
})

test('Reveal keeps content visible in server HTML', () => {
  const reveal = read('src/components/Reveal.tsx')
  assert.match(reveal, /initial=\{false\}/)
  assert.doesNotMatch(reveal, /initial=\{\{/)
})
