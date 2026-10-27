import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'

const module = { exports: {} }
const source = ts.transpileModule(fs.readFileSync('src/lib/seo/sitemap-xml.ts', 'utf8'), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText
vm.runInNewContext(source, { module, exports: module.exports, Date })
const { sitemapXml } = module.exports

test('Styled sitemap preserves dates, zero priority and language alternatives as XML', () => {
  const xml = sitemapXml([{
    url: 'https://fakturo.online/', lastModified: '2026-10-19', priority: 0,
    changeFrequency: 'weekly', alternates: { languages: {
      cs: 'https://fakturo.online/', en: 'https://fakturo.online/en',
    } },
  }, { url: 'https://fakturo.online/blog/vzor-faktury', lastModified: new Date('2026-10-25') }])
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<?xml-stylesheet type="text/css" href="/sitemap.css"?>'))
  assert.match(xml, /xmlns="http:\/\/www.sitemaps.org\/schemas\/sitemap\/0.9"/)
  assert.match(xml, /xmlns:xhtml="http:\/\/www.w3.org\/1999\/xhtml"/)
  assert.equal((xml.match(/<url>/g) ?? []).length, 2)
  assert.match(xml, /<lastmod>2026-10-19<\/lastmod>/)
  assert.match(xml, /<lastmod>2026-10-25T00:00:00.000Z<\/lastmod>/)
  assert.match(xml, /<priority>0<\/priority>/)
  assert.match(xml, /<changefreq>weekly<\/changefreq>/)
  assert.match(xml, /<xhtml:link rel="alternate" hreflang="en" href="https:\/\/fakturo.online\/en" \/>/)
  assert.doesNotMatch(xml, /<html|<script|text\/xsl/)
})

test('Sitemap escapes XML text and attributes rather than injecting markup', () => {
  const xml = sitemapXml([{
    url: 'https://fakturo.online/?a=1&b=<test>',
    alternates: { languages: { en: 'https://fakturo.online/en?label="A&B\'"' } },
  }])
  assert.match(xml, /<loc>https:\/\/fakturo.online\/\?a=1&amp;b=&lt;test&gt;<\/loc>/)
  assert.match(xml, /href="https:\/\/fakturo.online\/en\?label=&quot;A&amp;B&apos;&quot;"/)
  assert.doesNotMatch(xml, /<lastmod>|<priority>|<changefreq>/)
})
