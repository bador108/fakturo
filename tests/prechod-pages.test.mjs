import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import ts from 'typescript'

function load(file) {
  const filename = path.resolve(file)
  const module = { exports: {} }
  const source = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true },
  }).outputText
  vm.runInNewContext(source, {
    module,
    exports: module.exports,
    require: name => {
      if (name.startsWith('@/')) {
        const rel = `src/${name.slice(2)}`
        const hit = [`${rel}.ts`, `${rel}.tsx`, `${rel}/index.ts`].find(c => fs.existsSync(c))
        if (!hit) throw new Error(`Cannot resolve ${name}`)
        return load(hit)
      }
      if (name.startsWith('.')) {
        const rel = path.resolve(path.dirname(filename), name)
        const hit = [`${rel}.ts`, `${rel}.tsx`, `${rel}/index.ts`, rel].find(c => fs.existsSync(c))
        if (!hit) throw new Error(`Cannot resolve ${name} from ${file}`)
        return load(hit)
      }
      throw new Error(`Unexpected import ${name} from ${file}`)
    },
  }, { filename })
  return module.exports
}

const { PRECHOD_PATHS, TOOL_PATHS, CS_ONLY_PATHS } = load('src/lib/seo/cs-only-paths.ts')
const { PRECHOD_PAGES, getPrechodPage } = load('src/lib/seo/prechod-pages.ts')
const { posts } = load('src/lib/blog/index.ts')
const published = new Set(posts.map(post => post.slug))

function pageExists(href) {
  const clean = href.split('?')[0].split('#')[0]
  if (['/sign-up', '/sign-in', '/dashboard'].includes(clean)) return true
  if (clean.startsWith('/blog/')) return published.has(clean.slice('/blog/'.length))
  const slug = clean.replace(/^\//, '')
  return fs.existsSync(path.join('src/app/[locale]/(public)', slug, 'page.tsx')) ||
    fs.existsSync(path.join('src/app/[locale]/(auth)', slug, 'page.tsx'))
}

test('Every transition page has a route, unique title and H1, and titles stay within 60 characters', () => {
  const titles = new Set()
  const h1s = new Set()
  for (const slug of PRECHOD_PATHS) {
    const page = getPrechodPage(slug)
    assert.ok(page, slug)
    assert.equal(page.slug, slug)
    assert.ok(pageExists(slug), slug)
    assert.ok(page.title.length > 0 && page.title.length <= 60, `${slug} title ${page.title.length}: ${page.title}`)
    assert.ok(page.h1.length > 0)
    assert.ok(page.description.length >= 50)
    assert.ok(page.sections.length >= 2)
    assert.ok(page.faq.length >= 2)
    assert.ok(page.sources.length >= 1)
    assert.ok(page.ctaTitle && page.ctaText)
    assert.equal(titles.has(page.title), false, `duplicate title ${page.title}`)
    assert.equal(h1s.has(page.h1), false, `duplicate h1 ${page.h1}`)
    titles.add(page.title)
    h1s.add(page.h1)
  }
  assert.equal(Object.keys(PRECHOD_PAGES).sort().join(), [...PRECHOD_PATHS].sort().join())
})

test('Transition pages do not invent prices and link only to existing URLs', () => {
  const source = fs.readFileSync('src/lib/seo/prechod-pages.ts', 'utf8')
  assert.match(source, /PRICES\.free\.monthly/)
  assert.match(source, /PRICES\.start\.monthly/)
  assert.match(source, /PRICES\.start\.annual/)
  const missing = []
  for (const page of Object.values(PRECHOD_PAGES)) {
    const hrefs = page.related.map(item => item.href)
    const re = /\[([^\]]+)\]\(([^)]+)\)/g
    const texts = [page.intro, page.ctaText, ...page.faq.flat(), ...page.sections.flatMap(section => [
      ...(section.paragraphs ?? []),
      ...(section.steps ?? []).map(step => step.text),
    ])]
    for (const text of texts) {
      for (const match of text.matchAll(re)) {
        const href = match[2]
        if (href.startsWith('http')) continue
        hrefs.push(href)
      }
    }
    for (const href of hrefs) {
      if (!pageExists(href)) missing.push(`${page.slug} → ${href}`)
    }
    for (const sourceItem of page.sources) {
      assert.ok(sourceItem.url.startsWith('https://'), sourceItem.url)
      assert.ok(sourceItem.checked)
    }
  }
  assert.deepEqual(missing, [])
})

test('Transition and tool pages stay out of unfinished-placeholder wording', () => {
  const files = [
    'src/lib/seo/prechod-pages.ts',
    'src/components/seo/CsGuidePage.tsx',
    ...PRECHOD_PATHS.map(slug => `src/app/[locale]/(public)${slug}/page.tsx`),
    ...TOOL_PATHS.map(slug => `src/app/[locale]/(public)${slug}/page.tsx`),
  ]
  const forbidden = /Lorem ipsum|TODO:|FIXME|\[doplň\]|\bBador\b/i
  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8')
    assert.doesNotMatch(text, forbidden, file)
  }
})

test('Czech-only paths include transition pages and free tools, and appear in the sitemap', () => {
  for (const slug of [...PRECHOD_PATHS, ...TOOL_PATHS, '/kalkulacka-dph', '/jak-pisu-navody']) {
    assert.ok(CS_ONLY_PATHS.includes(slug), slug)
  }
  const sitemap = fs.readFileSync('src/lib/seo/sitemap.ts', 'utf8')
  assert.match(sitemap, /'\/alternativa-k-fakturoidu'/)
  assert.match(sitemap, /'\/generator-qr-platby'/)
  const llms = fs.readFileSync('src/lib/seo/llms.ts', 'utf8')
  for (const slug of [...PRECHOD_PATHS, ...TOOL_PATHS]) {
    assert.ok(llms.includes(`${slug}`), slug)
  }
})
