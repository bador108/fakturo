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
