import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'

const module = { exports: {} }
const source = ts.transpileModule(fs.readFileSync('src/lib/seo/sitemap.ts', 'utf8'), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText
vm.runInNewContext(source, { module, exports: module.exports, Date, require: () => ({}) })
const { sitemapXml } = module.exports

test('Sitemap is a plain urlset in the madebyjay style: loc and lastmod only', () => {
  const xml = sitemapXml([
    { loc: 'https://fakturo.online', lastmod: '2026-12-02' },
    { loc: 'https://fakturo.online/blog/vzor-faktury', lastmod: '2026-12-04' },
  ])
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'))
  assert.ok(xml.endsWith('</urlset>\n'))
  assert.equal((xml.match(/<url>/g) ?? []).length, 2)
  assert.ok(xml.includes('  <url>\n    <loc>https://fakturo.online</loc>\n    <lastmod>2026-12-02</lastmod>\n  </url>'))
  assert.match(xml, /<lastmod>2026-12-04<\/lastmod>/)
  assert.doesNotMatch(xml, /xhtml|hreflang|<priority>|<changefreq>|<html|<script|xml-stylesheet|T00:00:00/)
})

test('Sitemap escapes XML text rather than injecting markup', () => {
  const xml = sitemapXml([{ loc: 'https://fakturo.online/?a=1&b=<test>', lastmod: '2026-10-19' }])
  assert.match(xml, /<loc>https:\/\/fakturo\.online\/\?a=1&amp;b=&lt;test&gt;<\/loc>/)
})

test('Old sitemap serializer is gone and the route serves the new generator', () => {
  assert.equal(fs.existsSync('src/lib/seo/sitemap-xml.ts'), false)
  assert.match(fs.readFileSync('src/app/sitemap.xml/route.ts', 'utf8'), /sitemapXml\(\)/)
  const sitemap = fs.readFileSync('src/lib/seo/sitemap.ts', 'utf8')
  // Články s noindex se do sitemapy nedostanou, data nejsou datum buildu.
  assert.match(sitemap, /posts\.filter\(post => !post\.noindex\)/)
  assert.doesNotMatch(sitemap, /new Date\(\)/)
})
