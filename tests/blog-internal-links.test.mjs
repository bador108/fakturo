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
        const candidates = [`${rel}.ts`, `${rel}.tsx`, `${rel}/index.ts`]
        const hit = candidates.find(c => fs.existsSync(c))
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

const { posts } = load('src/lib/blog/index.ts')
const { PATH_CONSOLIDATIONS, REDIRECTED_BLOG_SLUGS } = load('src/lib/seo/consolidations.ts')
const LINK_RE = /\[([^\]]+)\]\(([^)]+)\)/g
const CTA_PATHS = ['/faktura-online-zdarma', '/sign-up']
const publishedSlugs = new Set(posts.map(post => post.slug))
const redirectedSlugs = new Set(REDIRECTED_BLOG_SLUGS)
const redirectedPaths = new Set(Object.keys(PATH_CONSOLIDATIONS))

function knownAppPaths() {
  const paths = new Set(['/', '/blog', '/sign-in', '/sign-up', '/dashboard'])
  const walk = dir => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const next = path.join(dir, entry.name)
      if (entry.isDirectory()) walk(next)
      else if (entry.name === 'page.tsx') {
        const rel = path.relative('src/app/[locale]', path.dirname(next)).replace(/\\/g, '/')
        const cleaned = rel
          .replace(/^\([^)]+\)\//, '')
          .replace(/\/\([^)]+\)\//g, '/')
          .replace(/\/\[\.\.\..*?\]$/, '')
          .replace(/\/\[.*?\]$/, '')
        if (cleaned === '.' || cleaned === '') paths.add('/')
        else if (!cleaned.includes('[')) paths.add(`/${cleaned}`)
      }
    }
  }
  walk('src/app/[locale]')
  // Route groups may leave prefixes like (public)/cenik if replace missed nested groups.
  for (const value of [...paths]) {
    if (value.includes('(')) paths.delete(value)
  }
  return paths
}

const APP_PATHS = knownAppPaths()

function collectBlockLinks(blocks) {
  const links = []
  const pushFrom = text => {
    if (typeof text !== 'string') return
    for (const match of text.matchAll(LINK_RE)) links.push({ label: match[1], href: match[2] })
  }
  for (const block of blocks) {
    if (block.t === 'p' || block.t === 'quote') pushFrom(block.text)
    else if (block.t === 'ul' || block.t === 'ol') block.items.forEach(pushFrom)
    else if (block.t === 'tip') pushFrom(block.text)
    else if (block.t === 'table') {
      block.headers.forEach(pushFrom)
      block.rows.flat().forEach(pushFrom)
    } else if (block.t === 'faq') {
      for (const item of block.items) {
        pushFrom(item.q)
        pushFrom(item.a)
      }
    } else if (block.t === 'downloads') {
      for (const item of block.items) links.push({ label: item.label, href: item.href })
    } else if (block.t === 'figure') {
      if (block.src) links.push({ label: block.alt || 'obrázek', href: block.src })
      if (block.pdf) links.push({ label: 'PDF', href: block.pdf })
    }
  }
  return links
}

function pathnameOf(href) {
  const trimmed = href.trim()
  if (trimmed.startsWith('mailto:') || trimmed.startsWith('tel:') || trimmed.startsWith('#')) return null
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    const url = new URL(trimmed)
    if (!['fakturo.online', 'www.fakturo.online'].includes(url.hostname)) return null
    return url.pathname
  }
  return trimmed.split('?')[0].split('#')[0]
}

function isGeneratorOrSignup(href) {
  const pathname = pathnameOf(href)
  if (!pathname) return false
  return CTA_PATHS.some(path => pathname === path)
}

function publicFileExists(pathname) {
  const rel = pathname.replace(/^\//, '')
  return fs.existsSync(path.join('public', rel))
}

function isKnownInternalPath(pathname) {
  if (!pathname || pathname === '/') return true
  const clean = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname
  if (publicFileExists(clean)) return true
  if (clean === '/blog') return true
  if (clean.startsWith('/blog/')) {
    const slug = clean.slice('/blog/'.length)
    if (slug.includes('/')) return false
    return publishedSlugs.has(slug)
  }
  if (APP_PATHS.has(clean)) return true
  return false
}

const articlePage = fs.readFileSync('src/app/[locale]/(public)/blog/[slug]/page.tsx', 'utf8')

test('Every article page has a CTA block to the generator and sign-up', () => {
  assert.match(articlePage, /Vystav fakturu online zdarma/)
  assert.match(articlePage, /href="\/faktura-online-zdarma"/)
  assert.match(articlePage, /href="\/sign-up"/)
})

test('Every published article links to the generator or sign-up and to at least two other articles', () => {
  const missingCta = []
  const missingInternal = []
  for (const post of posts) {
    const bodyLinks = collectBlockLinks(post.blocks)
    const relatedLinks = post.related.map(slug => ({ label: slug, href: `/blog/${slug}` }))
    // CTA musí být v těle článku. Společný blok na stránce hlídá test výše.
    const hasCta = bodyLinks.some(link => isGeneratorOrSignup(link.href))
    if (!hasCta) missingCta.push(post.slug)
    const articleTargets = new Set()
    for (const link of [...bodyLinks, ...relatedLinks]) {
      const pathname = pathnameOf(link.href)
      if (!pathname || !pathname.startsWith('/blog/')) continue
      const slug = pathname.slice('/blog/'.length).replace(/\/$/, '')
      if (publishedSlugs.has(slug) && slug !== post.slug) articleTargets.add(slug)
    }
    if (articleTargets.size < 2) missingInternal.push(`${post.slug} (${articleTargets.size})`)
  }
  assert.deepEqual(missingCta, [])
  assert.deepEqual(missingInternal, [])
})

test('No published article links to a redirected URL or a missing page', () => {
  const redirected = []
  const missing = []
  for (const post of posts) {
    const links = [
      ...collectBlockLinks(post.blocks),
      ...post.related.map(slug => ({ label: slug, href: `/blog/${slug}` })),
    ]
    for (const link of links) {
      const pathname = pathnameOf(link.href)
      if (!pathname) continue
      const clean = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname
      if (redirectedPaths.has(clean) || (clean.startsWith('/blog/') && redirectedSlugs.has(clean.slice('/blog/'.length)))) {
        redirected.push(`${post.slug} → ${link.href}`)
        continue
      }
      if (link.href.startsWith('http://') || link.href.startsWith('https://')) continue
      if (!isKnownInternalPath(clean)) missing.push(`${post.slug} → ${link.href}`)
    }
  }
  assert.deepEqual(redirected, [])
  assert.deepEqual(missing, [])
})

test('Homepage guides section uses three real published articles and appears only in Czech', () => {
  const source = fs.readFileSync('src/components/home/HomeGuides.tsx', 'utf8')
  const listed = [...source.matchAll(/'([a-z0-9-]+)'/g)]
    .map(match => match[1])
    .filter(slug => publishedSlugs.has(slug))
  const unique = [...new Set(listed)]
  assert.equal(unique.length, 3, unique.join(', '))
  for (const slug of unique) {
    const post = posts.find(item => item.slug === slug)
    assert.ok(post, slug)
    assert.ok(post.title.length > 0)
    assert.equal(post.noindex, undefined)
    assert.match(source, /post\.title/)
    assert.match(source, /post\.description/)
  }
  const home = fs.readFileSync('src/app/[locale]/page.tsx', 'utf8')
  assert.match(home, /locale === 'cs' && <Reveal><HomeGuides \/><\/Reveal>/)
  const hero = home.slice(home.indexOf('function Hero('), home.indexOf('function FAQ('))
  assert.doesNotMatch(hero, /HomeGuides/)
})
