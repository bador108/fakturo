import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import ts from 'typescript'

function load(file) {
  const module = { exports: {} }
  const source = ts.transpileModule(fs.readFileSync(path.resolve(file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  vm.runInNewContext(source, { module, exports: module.exports })
  return module.exports
}

const { parseDecimal, formatDecimalInput } = load('src/lib/forms/decimal.ts')

test('Czech decimal comma and English dot give the same amount', () => {
  assert.equal(parseDecimal('1500,50'), 1500.5)
  assert.equal(parseDecimal('1500.50'), 1500.5)
  assert.equal(parseDecimal(' 1 500,50 '), 1500.5)
  assert.equal(parseDecimal('1\u00a0500,50'), 1500.5)
  assert.equal(parseDecimal('1.500,50'), 1500.5)
  assert.equal(parseDecimal('1,500.50'), 1500.5)
  assert.equal(parseDecimal('0,333'), 0.333)
  assert.equal(parseDecimal('2'), 2)
  assert.equal(parseDecimal('-100,5'), -100.5)
})

test('Unfinished edits are accepted, nonsense is rejected without throwing', () => {
  assert.equal(parseDecimal(''), 0)
  assert.equal(parseDecimal('1500,'), 1500)
  assert.equal(parseDecimal(',5'), 0.5)
  for (const bad of ['abc', '1,2,3', '1.2.3', '12a', ',', '.', '1e5', '--1']) assert.equal(parseDecimal(bad), null, bad)
})

test('Stored numbers are shown in the page decimal style and survive a round trip', () => {
  assert.equal(formatDecimalInput(1500.5, ','), '1500,5')
  assert.equal(formatDecimalInput(1500.5, '.'), '1500.5')
  assert.equal(formatDecimalInput(0, ','), '0')
  assert.equal(formatDecimalInput(null, ','), '')
  for (const n of [0, 1, 2.5, 1500.5, 0.001, 123456.78]) assert.equal(parseDecimal(formatDecimalInput(n, ',')), n)
})

test('Generator item fields use the decimal text field with a visible label', () => {
  const page = fs.readFileSync('src/components/generator/InvoiceGenerator.tsx', 'utf8')
  assert.equal((page.match(/<DecimalInput /g) ?? []).length, 2)
  assert.doesNotMatch(page, /type="number"/)
  const field = fs.readFileSync('src/components/ui/decimal-input.tsx', 'utf8')
  assert.match(field, /type="text"/)
  assert.match(field, /inputMode="decimal"/)
})
