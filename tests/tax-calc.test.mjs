import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import ts from 'typescript'

// Daňové výpočty OSVČ 2026 (lib/taxEstimate). Očekávané hodnoty jsou spočítané ručně podle
// § 7 odst. 7 ZDP (stropy paušálních výdajů), ČSSZ (55 % zisku), VZP (50 % zisku) a podmínek
// paušální daně podle Finanční správy.
function load(file) {
  const module = { exports: {} }
  const source = ts.transpileModule(fs.readFileSync(path.resolve(file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  vm.runInNewContext(source, { module, exports: module.exports })
  return module.exports
}

const te = load('src/lib/taxEstimate.ts')
const plain = v => JSON.parse(JSON.stringify(v))
const { rules } = te.rulesFor(2026)
const messages = Object.fromEntries(['cs', 'sk', 'en', 'de', 'fr', 'es', 'it', 'pl', 'nl', 'pt'].map(l => [l, JSON.parse(fs.readFileSync(`src/i18n/messages/${l}.json`, 'utf8'))]))

test('flat-rate expenses cap the expenses, not the income', () => {
  assert.equal(te.flatExpenses(500_000, 60), 300_000)
  assert.equal(te.flatExpenses(1_500_000, 60), 900_000)
  assert.equal(te.flatExpenses(2_000_000, 60), 1_200_000)
  assert.equal(te.flatExpenses(3_000_000, 60), 1_200_000)
  assert.equal(te.flatExpenses(1_500_000, 80), 1_200_000)
  assert.equal(te.flatExpenses(2_500_000, 80), 1_600_000)
  assert.equal(te.flatExpenses(1_200_000, 40), 480_000)
  assert.equal(te.flatExpenses(3_000_000, 40), 800_000)
  assert.equal(te.flatExpenses(1_000_000, 30), 300_000)
  assert.equal(te.flatExpenses(3_000_000, 30), 600_000)
})

test('income 2 000 000 Kč with 60 % flat expenses costs 271 641 Kč a year', () => {
  const b = te.calcBreakdown(2_000_000, te.flatExpenses(2_000_000, 60), rules)
  // zisk 800 000; daň 15 % × 800 000 − 30 840 = 89 160; sociální ⌈440 000 × 0,292⌉ = 128 481;
  // zdravotní ⌈400 000 × 0,135⌉ = 54 000
  assert.deepEqual(plain(b), { expenses: 1_200_000, profit: 800_000, incomeTax: 89_160, social: 128_481, health: 54_000, total: 271_641 })
})

test('social insurance uses 55 % of profit, health 50 %', () => {
  const b = te.calcBreakdown(1_200_000, 720_000, rules)
  assert.equal(b.social, 77_088) // ⌈480 000 × 0,55 × 0,292⌉
  assert.equal(b.health, 39_664) // 480 000 × 0,5 × 0,135 = 32 400 je pod ročním minimem 39 664
  assert.equal(b.incomeTax, 41_160)
  assert.equal(b.total, 157_912)
  assert.equal(rules.social.baseShare, 0.55)
  assert.equal(rules.health.baseShare, 0.5)
})

test('yearly minimum and maximum insurance for 2026', () => {
  const zero = te.calcBreakdown(0, 0, rules)
  assert.equal(zero.social, 60_056) // ⌈12 × 17 139 × 0,292⌉
  assert.equal(zero.health, 39_664) // ⌈12 × 24 483,5 × 0,135⌉
  const high = te.calcBreakdown(5_000_000, 0, rules)
  assert.equal(high.social, Math.ceil(48 * 48_967 * 0.292)) // strop 2 350 416 Kč
  const over36 = te.calcBreakdown(2_500_000, 0, rules)
  assert.equal(over36.social, 401_500)
  assert.equal(over36.incomeTax, 403_136)
})

test('flat-tax bands follow the Financial Administration conditions', () => {
  const y = m => m * 12
  const cases = [
    [900_000, 30, 1, y(9_162)],
    [1_000_000, 40, 1, y(9_162)],
    [1_200_000, 60, 1, y(9_162)],
    [1_500_000, 60, 1, y(9_162)],
    [1_700_000, 60, 2, y(16_745)],
    [2_000_000, 60, 2, y(16_745)],
    [1_700_000, 80, 1, y(9_162)],
    [2_000_000, 80, 1, y(9_162)],
    [1_200_000, 40, 2, y(16_745)],
    [1_400_000, 30, 2, y(16_745)],
    [1_600_000, 40, 3, y(27_139)],
    [2_000_000, 30, 3, y(27_139)],
  ]
  for (const [income, pct, band, yearly] of cases) {
    const r = te.calcFlatTax(income, false, pct, rules)
    assert.equal(r.eligible, true, `${income} ${pct}`)
    assert.equal(r.band, band, `${income} ${pct}`)
    assert.equal(r.yearly, yearly, `${income} ${pct}`)
    assert.equal(r.reason, band === 1 ? undefined : 'band2')
  }
  assert.deepEqual(plain(te.calcFlatTax(2_000_001, false, 80, rules)), { eligible: false, band: null, yearly: 0, reason: 'over' })
  assert.deepEqual(plain(te.calcFlatTax(500_000, true, 60, rules)), { eligible: false, band: null, yearly: 0, reason: 'vatPayer' })
})

test('every locale explains 55 % social base and the real band conditions', () => {
  for (const [locale, m] of Object.entries(messages)) {
    const cz = m.taxEstimate.cz
    assert.match(cz.rates, /55\s?%/, locale)
    assert.match(cz.rates, /50\s?%/, locale)
    assert.match(cz.reasons.band2, /2/, locale)
    assert.match(cz.reasons.band2, /1,5|1\.5/, locale)
    assert.doesNotMatch(cz.rates, /half|polovin|polovic|Hälfte|moitié|mitad|metà|połowy|helft|metade/i, locale)
  }
})
