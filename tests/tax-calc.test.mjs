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

test('income 2 000 000 Kč with 60 % flat expenses costs 271 640 Kč a year', () => {
  const b = te.calcBreakdown(2_000_000, te.flatExpenses(2_000_000, 60), rules)
  // zisk 800 000; daň 15 % × 800 000 − 30 840 = 89 160; sociální 440 000 × 0,292 = 128 480 (dřív 128 481 kvůli chybě plovoucí čárky);
  // zdravotní ⌈400 000 × 0,135⌉ = 54 000
  assert.deepEqual(plain(b), { expenses: 1_200_000, profit: 800_000, incomeTax: 89_160, social: 128_480, health: 54_000, total: 271_640, socialAtMin: false, healthAtMin: false, socialExempt: false })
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

// Pojistné 2026 po změně od 1. 7. 2026 (zákon č. 90/2026 Sb.) a varianty situace OSVČ.
// Zdroje: ČSSZ https://www.cssz.gov.cz/zmena-vyse-minimalnich-zaloh-osvc-v-roce-2024,
// https://www.cssz.gov.cz/-/informace-pro-osvc-o-zmene-pojistneho-na-duchodove-pojisteni-od-1-7-2026,
// https://www.cssz.gov.cz/duchodove-pojisteni-osvc-povinna-ucast; VZP
// https://www.vzp.cz/platci/informace/osvc/osvc-minimalni-vyse-zaloh; § 2 odst. 2 a § 3a zákona č. 592/1992 Sb.

test('2026 social minimum: advances change in July, yearly premium uses the lower minimum for the whole year', () => {
  const zero = te.calcBreakdown(0, 0, rules)
  // Konečné pojistné: ⌈12 × 17 139 × 0,292⌉ = 60 056 Kč (ČSSZ: o 8 577 Kč méně než při 40 % po celý rok).
  assert.equal(zero.social, 60_056)
  assert.equal(Math.ceil(12 * 19_587 * 0.292) - zero.social, 8_577)
  assert.equal(zero.socialAtMin, true)
  const adv = te.minimumAdvances(rules)
  // Zálohy: 6 × 5 720 + 6 × 5 005 = 64 350 Kč; přeplatek za leden až červen 6 × 715 = 4 290 Kč.
  assert.equal(adv.social, 64_350)
  assert.equal(adv.socialRefundH1, 4_290)
  assert.deepEqual(plain(rules.social.minAdvances), [{ months: 6, amount: 5_720 }, { months: 6, amount: 5_005 }])
  assert.equal(Math.ceil(19_587 * 0.292), 5_720)
  assert.equal(Math.ceil(17_139 * 0.292), 5_005)
})

test('health minimum: yearly premium rounds once, monthly advances round every month', () => {
  const zero = te.calcBreakdown(0, 0, rules)
  assert.equal(zero.health, 39_664) // ⌈293 802 × 0,135⌉ = ⌈39 663,27⌉
  assert.equal(zero.healthAtMin, true)
  assert.equal(Math.ceil(rules.health.minBaseMonthly * rules.health.rate), 3_306)
  const adv = te.minimumAdvances(rules)
  assert.equal(adv.health, 39_672) // 12 × 3 306
  assert.equal(adv.total, 104_022)
  assert.equal(zero.total, 99_720)
  assert.equal(adv.total - zero.total, 4_302)
})

test('newly self-employed use the reduced social minimum of 12 242 Kč, health minimum stays', () => {
  const b = te.calcBreakdown(0, 0, rules, { situation: 'starting' })
  assert.equal(b.social, 42_896) // ⌈12 × 12 242 × 0,292⌉
  assert.equal(b.health, 39_664)
  assert.equal(rules.social.startingMinMonthly, Math.ceil(12_242 * 0.292))
  const half = te.calcBreakdown(0, 0, rules, { situation: 'starting', months: 6 })
  assert.equal(half.social, 21_448) // ⌈6 × 12 242 × 0,292⌉
  assert.equal(half.health, 19_832) // ⌈6 × 24 483,5 × 0,135⌉
  assert.equal(te.calcFlatTax(500_000, false, 60, rules, { situation: 'starting', months: 6 }).yearly, 6 * 9_162)
})

test('side activity next to a job: social only above the decisive amount, no health minimum, no flat tax', () => {
  assert.equal(te.decisiveAmount(rules), 117_521)
  assert.equal(te.decisiveAmount(rules, 6), 58_757) // 117 521 − 6 × 9 794
  const below = te.calcBreakdown(250_000, 150_000, rules, { situation: 'secondary' })
  assert.deepEqual(plain(below), { expenses: 150_000, profit: 100_000, incomeTax: 15_000, social: 0, health: 6_750, total: 21_750, socialAtMin: false, healthAtMin: false, socialExempt: true })
  const atThreshold = te.calcBreakdown(117_521, 0, rules, { situation: 'secondary' })
  assert.equal(atThreshold.socialExempt, false)
  assert.equal(atThreshold.social, 18_877) // minimum ⌈12 × 5 387 × 0,292⌉ je vyšší než 55 % zisku
  const above = te.calcBreakdown(200_000, 0, rules, { situation: 'secondary' })
  assert.equal(above.social, 32_120)
  assert.equal(above.health, 13_500)
  assert.equal(above.incomeTax, 30_000) // sleva na poplatníka je u zaměstnavatele
  assert.deepEqual(plain(te.calcFlatTax(200_000, false, 60, rules, { situation: 'secondary' })), { eligible: false, band: null, yearly: 0, reason: 'employed' })
})

test('student or other state-insured: no health minimum, social follows side-activity rules', () => {
  const zero = te.calcBreakdown(0, 0, rules, { situation: 'stateInsured' })
  assert.equal(zero.total, 0)
  const b = te.calcBreakdown(100_000, 0, rules, { situation: 'stateInsured' })
  assert.equal(b.social, 0)
  assert.equal(b.socialExempt, true)
  assert.equal(b.health, 6_750)
  assert.equal(b.incomeTax, 0) // 15 000 − sleva 30 840
  assert.equal(te.calcFlatTax(100_000, false, 60, rules, { situation: 'stateInsured' }).eligible, true)
})

test('equal totals for actual and flat-rate expenses are reported as a tie at the minimum', () => {
  const e = te.estimate(50_000, 6_000, 60, false, rules)
  assert.equal(e.actual.total, 99_720)
  assert.equal(e.flatExp.total, 99_720)
  assert.equal(e.tie, true)
  assert.equal(e.tieAtMinimum, true)
  const big = te.estimate(2_000_000, 400_000, 60, false, rules)
  assert.equal(big.tie, false)
  assert.equal(big.tieAtMinimum, false)
  assert.equal(big.best.key, 'flatTax')
})

test('income 175 000 Kč with 60 % flat expenses on main activity is 99 720 Kč', () => {
  const b = te.calcBreakdown(175_000, te.flatExpenses(175_000, 60), rules)
  assert.equal(b.profit, 70_000)
  assert.equal(b.incomeTax, 0)
  assert.equal(b.social, 60_056)
  assert.equal(b.health, 39_664)
  assert.equal(b.total, 99_720)
  assert.equal(b.socialAtMin, true)
  assert.equal(b.healthAtMin, true)
  const starting = te.calcBreakdown(175_000, te.flatExpenses(175_000, 60), rules, { situation: 'starting' })
  assert.equal(starting.social, 42_896)
  assert.equal(starting.health, 39_664)
  assert.equal(starting.incomeTax, 0)
  assert.equal(starting.total, 82_560)
  const secondary = te.calcBreakdown(175_000, te.flatExpenses(175_000, 60), rules, { situation: 'secondary' })
  assert.equal(secondary.social, 0)
  assert.equal(secondary.socialExempt, true)
  assert.equal(secondary.health, 4_725)
  assert.equal(secondary.incomeTax, 10_500)
  assert.equal(secondary.total, 15_225)
  const halfYear = te.calcBreakdown(175_000, te.flatExpenses(175_000, 60), rules, { months: 6 })
  assert.equal(halfYear.social, 30_028)
  assert.equal(halfYear.health, 19_832)
  assert.equal(halfYear.incomeTax, 0)
  assert.equal(halfYear.total, 49_860)
})

test('every locale has the situation choices, tie message and payment-date basis', () => {
  for (const [locale, m] of Object.entries(messages)) {
    const cz = m.taxEstimate.cz
    for (const s of te.SITUATIONS) {
      assert.ok(cz.situations[s], `${locale} ${s}`)
      assert.ok(cz.situationHints[s], `${locale} hint ${s}`)
    }
    for (const key of ['tieLabel', 'tieMinimum', 'partialYearNote', 'pendingNote', 'advancesTitle', 'advancesNote', 'socialExempt', 'months', 'monthsHint', 'situation', 'minimumExplain', 'minimumExplainTie', 'minimumExplainTaxed', 'minimumExplainStarting', 'minimumSecondaryHint', 'minimumSecondaryAction']) assert.ok(cz[key], `${locale} ${key}`)
    assert.ok(cz.reasons.employed, `${locale} employed`)
    assert.match(cz.rates, /\{socialMinH1\}/, locale)
    assert.match(cz.basis, /\{year\}/, locale)
  }
  assert.doesNotMatch(messages.cs.taxEstimate.cz.basis, /podle data vystavení faktury a stavu zaplaceno/)
  assert.match(messages.cs.taxEstimate.cz.basis, /den, kdy platba přišla/)
  const explain = messages.cs.taxEstimate.cz
  assert.match(explain.minimumExplain, /minimální pojištění/)
  assert.match(explain.minimumExplain, /slevě na poplatníka/)
  assert.match(explain.minimumExplain, /\{insurance\}/)
  assert.match(explain.minimumExplainTie, /paušálem/)
  assert.match(explain.minimumExplainTie, /\{flatProfit\}/)
  assert.match(explain.minimumSecondaryHint, /vedlejší činnosti/)
  assert.match(explain.minimumSecondaryHint, /zaměstnání/)
  assert.match(explain.minimumSecondaryAction, /situaci/)
})
