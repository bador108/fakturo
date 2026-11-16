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

const late = load('src/lib/blog/late-payment.ts')
const vat = load('src/lib/blog/vat-threshold.ts')

test('Late-payment interest matches the worked example in the splatnost article', () => {
  assert.equal(late.LATE_PAYMENT_RATES_2026.h2.interest, 11.75)
  assert.equal(late.interestForPeriod(50_000, 30, 'h2'), 482.88)
  assert.equal(late.halfYearOf('2026-09-15'), 'h2')
  assert.equal(late.halfYearOf('2026-01-01'), 'h1')
})

test('VAT threshold watcher uses the two statutory limits from the article', () => {
  const belowLow = vat.vatThresholdStatus(1_800_000)
  assert.equal(belowLow.status, 'below')
  assert.equal(belowLow.limit, vat.VAT_TURNOVER_LIMIT)

  const atLimit = vat.vatThresholdStatus(2_000_000)
  assert.equal(atLimit.status, 'below')
  assert.equal(atLimit.limit, vat.VAT_TURNOVER_LIMIT)

  const nextYear = vat.vatThresholdStatus(2_000_000.01)
  assert.equal(nextYear.status, 'next-year')
  assert.equal(nextYear.limit, vat.VAT_TURNOVER_LIMIT)
  assert.equal(nextYear.immediate, vat.VAT_IMMEDIATE_LIMIT)

  const atImmediate = vat.vatThresholdStatus(2_536_500)
  assert.equal(atImmediate.status, 'next-year')
  assert.equal(atImmediate.limit, vat.VAT_TURNOVER_LIMIT)
  assert.equal(atImmediate.immediate, vat.VAT_IMMEDIATE_LIMIT)

  const immediate = vat.vatThresholdStatus(2_536_500.01)
  assert.equal(immediate.status, 'immediate')
  assert.equal(immediate.immediate, vat.VAT_IMMEDIATE_LIMIT)

  assert.equal(vat.vatThresholdStatus(-1), null)
})
