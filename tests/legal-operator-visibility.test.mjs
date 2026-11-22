import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import ts from 'typescript'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const ICO = '29695759'
const LOCALES = ['cs', 'en', 'de', 'fr', 'es', 'it', 'pl', 'nl', 'pt', 'sk']

function loadMessages(locale) {
  return JSON.parse(fs.readFileSync(path.join('src/i18n/messages', `${locale}.json`), 'utf8'))
}

function walkStrings(value, acc = []) {
  if (typeof value === 'string') acc.push(value)
  else if (Array.isArray(value)) value.forEach(item => walkStrings(item, acc))
  else if (value && typeof value === 'object') Object.values(value).forEach(item => walkStrings(item, acc))
  return acc
}

function loadTs(file) {
  const filename = path.resolve(file)
  const module = { exports: {} }
  const source = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true, jsx: ts.JsxEmit.React },
  }).outputText
  vm.runInNewContext(source, {
    module, exports: module.exports,
    require: name => {
      if (name.startsWith('@/')) return loadTs(`src/${name.slice(2)}.ts`)
      if (name.startsWith('.')) return loadTs(`${path.resolve(path.dirname(filename), name)}.ts`)
      return require(name)
    },
  }, { filename })
  return module.exports
}

test('IČO provozovatele není vidět na úvodu ani na stránce O nás v žádném jazyce', () => {
  for (const locale of LOCALES) {
    const messages = loadMessages(locale)
    const visible = [
      ...messages.home.faq.map(item => item.a),
      ...messages.aboutPage.trustItems.map(item => item.text),
    ]
    assert.equal(messages.home.trustA, undefined, `${locale} still has home.trustA`)
    for (const item of messages.home.faq) {
      assert.doesNotMatch(item.a, /Jiří Zahrádka/, `${locale} FAQ still names the operator: ${item.a}`)
    }
    assert.match(messages.aboutPage.trustItems[0].text, /Jiří Zahrádka/, `${locale} O nás lost the operator name`)
    for (const text of visible) {
      assert.doesNotMatch(text, new RegExp(ICO), `${locale}: ${text}`)
    }
    const hits = walkStrings({ home: messages.home, aboutPage: messages.aboutPage }).filter(text => text.includes(ICO))
    assert.deepEqual(hits, [], `${locale} home/about messages still contain IČO`)
  }
})

test('IČO zůstává v obchodních podmínkách a v zásadách GDPR', () => {
  const files = [
    'src/app/[locale]/(public)/obchodni-podminky/page.tsx',
    'src/app/[locale]/(public)/gdpr/page.tsx',
    'src/components/legal/TermsEn.tsx',
    'src/components/legal/GdprEn.tsx',
  ]
  for (const file of files) {
    const source = fs.readFileSync(file, 'utf8')
    assert.match(source, new RegExp(ICO), file)
  }
})

test('Strukturovaná data Organization dál uvádějí IČO, úvodní stránka ho ve viditelném textu neopakuje', () => {
  const { organizationJsonLd, OPERATOR_ICO } = loadTs('src/lib/seo/product.ts')
  assert.equal(OPERATOR_ICO, ICO)
  assert.equal(organizationJsonLd().identifier.value, ICO)

  const home = fs.readFileSync('src/app/[locale]/page.tsx', 'utf8')
  assert.doesNotMatch(home, /t\('trustA'\)/)
  assert.doesNotMatch(home, /Jiří Zahrádka, Česká republika/)
  assert.doesNotMatch(home, new RegExp(ICO))
})
