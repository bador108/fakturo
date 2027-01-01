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

test('Late-payment calculator writes the due date without a stray full stop before "a"', () => {
  assert.equal(late.formatCzDate('2026-10-01'), '1. 10. 2026')
  assert.equal(late.formatCzDate('nesmysl'), null)
  const sentence = late.paymentTimelineSentence('2026-10-01', 30, '31. 10. 2026')
  assert.equal(sentence, 'Když byla splatnost 1. 10. 2026 a prodlení trvalo 30 dní, zaplaceno bylo 31. 10. 2026.')
  assert.ok(!/\d{4}\. a\b/.test(sentence))
  const source = fs.readFileSync('src/components/blog/LatePaymentCalculator.tsx', 'utf8')
  assert.ok(!/\)\}\. a\b/.test(source), 'komponenta nesmí skládat datum s tečkou za rokem')
  assert.ok(source.includes('paymentTimelineSentence'))
})

test('Every image used in blog articles exists in public/', () => {
  const dir = 'src/lib/blog'
  const files = []
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => e.isDirectory() ? walk(path.join(d, e.name)) : files.push(path.join(d, e.name)))
  walk(dir)
  const missing = []
  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8')
    for (const m of text.matchAll(/src:\s*'(\/[^']+\.(?:png|webp|jpe?g|svg|gif))'/g)) {
      if (!fs.existsSync(path.join('public', m[1]))) missing.push(`${file}: ${m[1]}`)
    }
  }
  assert.deepEqual(missing, [])
})

test('Late-payment interest for the first half of 2027 is 12 %', () => {
  assert.equal(late.LATE_PAYMENT_RATES.h1_2027.interest, 12)
  assert.equal(late.interestForPeriod(50_000, 30, 'h1_2027'), 493.15)
  assert.equal(late.interestForPeriod(50_000, 30, 'h2'), 482.88)
})
