import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import ts from 'typescript'
import React from 'react'

const PLACEHOLDER = /\[(jméno autora|fotka|sídlo|příběh vzniku|krátké představení|odkaz na LinkedIn)\]/

const PUBLIC_ROOTS = [
  'src/app/[locale]/(public)',
  'src/app/[locale]/page.tsx',
  'src/components/blog',
  'src/components/home',
  'src/components/layout',
  'src/components/seo',
  'src/components/generator',
  'src/lib/blog/posts',
  'src/lib/seo/landing-pages.ts',
  'src/lib/seo/llms.ts',
  'src/i18n/messages',
]

function walk(target, acc = []) {
  const stat = fs.statSync(target)
  if (stat.isDirectory()) {
    for (const name of fs.readdirSync(target)) walk(path.join(target, name), acc)
  } else if (/\.(tsx?|jsx?|json|md)$/.test(target)) acc.push(target)
  return acc
}

test('Public page source does not contain unfinished author or about placeholders', () => {
  const files = PUBLIC_ROOTS.flatMap(root => walk(root))
  const hits = []
  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8')
    if (PLACEHOLDER.test(text)) hits.push(`${file}: ${text.match(PLACEHOLDER)[0]}`)
  }
  assert.deepEqual(hits, [])
})

test('Author box renders nothing until the profile is filled in', () => {
  const module = { exports: {} }
  const source = ts.transpileModule(fs.readFileSync('src/components/blog/AuthorBox.tsx', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React, esModuleInterop: true },
  }).outputText
  vm.runInNewContext(source, {
    module, exports: module.exports, React,
    require: name => {
      if (name === 'next/link' || name === 'next/link.js') return { __esModule: true, default: 'a' }
      if (name === '@/lib/seo/product') return { OPERATOR_NAME: 'Jiří Zahrádka' }
      throw new Error(name)
    },
  })
  const { isAuthorPublished, AUTHOR_PROFILE } = module.exports
  assert.equal(isAuthorPublished(), false)
  assert.equal(AUTHOR_PROFILE.name, '')
  assert.equal(AUTHOR_PROFILE.bio, '')
  assert.equal(AUTHOR_PROFILE.photoSrc, '')
  assert.equal(isAuthorPublished({ name: '[jméno autora]', bio: '[krátké představení]', photoSrc: '[fotka]' }), false)
  assert.equal(isAuthorPublished({ name: 'Jana Nováková', bio: 'Píše návody o fakturaci.', photoSrc: '/blog/ui/author.jpg' }), true)
})

// Veřejný text nesmí slibovat obsah, který teprve „doplníme“ (představení autora, fotografie, praxe).
const PROMISE = /(představení|fotografi[ie]|praxi|životopis)[^.\n]{0,80}doplníme|doplníme,?\s+až\s+(je\s+)?(autor|majitel|provozovatel)/i

test('Public pages do not announce missing author content', () => {
  const files = PUBLIC_ROOTS.flatMap(root => walk(root))
  const hits = []
  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8')
    if (PROMISE.test(text)) hits.push(`${file}: ${text.match(PROMISE)[0]}`)
  }
  assert.deepEqual(hits, [])
})

test('Editorial page mentions the author box only once the profile is filled in', () => {
  const source = fs.readFileSync('src/app/[locale]/(public)/jak-pisu-navody/page.tsx', 'utf8')
  assert.match(source, /isAuthorPublished\(\) && /)
  assert.doesNotMatch(source, /rámeček o autorovi nezobrazuje/)
})
