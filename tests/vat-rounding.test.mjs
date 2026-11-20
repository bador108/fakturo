import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'
import { createRequire } from 'node:module'

// DPH podle § 37 ZDPH: daň za každou sazbu ze součtu základů, zaokrouhlená na haléře, bez chyb
// plovoucí čárky; PDF u přenesené daňové povinnosti bez sazby; CZK rekapitulace sedí.
const require = createRequire(import.meta.url)
const cache = new Map()
function load(file) {
  const abs = path.resolve(file)
  if (cache.has(abs)) return cache.get(abs).exports
  const module = { exports: {} }
  cache.set(abs, module)
  const source = ts.transpileModule(fs.readFileSync(abs, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText
  const req = name => {
    if (name.startsWith('@/')) {
      const base = path.join('src', name.slice(2))
      for (const ext of ['.ts', '.tsx', '/index.ts']) if (fs.existsSync(base + ext)) return load(base + ext)
      throw new Error(`missing ${name}`)
    }
    if (name === 'clsx') return { clsx: () => '' }
    if (name === 'tailwind-merge') return { twMerge: () => '' }
    return require(name)
  }
  new Function('exports', 'require', 'module', source)(module.exports, req, module)
  return module.exports
}

const { calcTotals, lineAmount } = load('src/lib/utils.ts')
const { vatFromNet, vatFromGross } = load('src/lib/vat.ts')
const { renderInvoiceHtml } = load('src/lib/invoiceHtml.ts')
const { vatDueForMonth, netProfitExVat } = load('src/lib/dashboardFinance.ts')
const { COUNTRIES } = load('src/lib/countries.ts')

const it = (quantity, unit_price, vat_rate) => ({ description: 'Konzultace', quantity, unit: 'hod', unit_price, vat_rate })
const plain = v => JSON.parse(JSON.stringify(v))
const cents = n => Math.round(n * 100)
const isCents = n => Math.abs(n * 100 - Math.round(n * 100)) < 1e-9

test('multi-rate invoice: VAT per rate from the rate base, rows add up to the stored totals', () => {
  const r = calcTotals([it(1, 130.61, 21), it(1, 76.81, 12), it(1, 20.61, 21)], true, false)
  assert.deepEqual(plain(r.vatBreakdown), [
    { rate: 12, base: 76.81, vat: 9.22, total: 86.03 },
    { rate: 21, base: 151.22, vat: 31.76, total: 182.98 },
  ])
  assert.equal(r.subtotal, 228.03)
  assert.equal(r.vat_amount, 40.98)
  assert.equal(r.total, 269.01)
})

test('no floating-point noise: 0.10 + 0.20, three-decimal quantity, storno mirrors invoice', () => {
  const a = calcTotals([it(1, 0.1, 21), it(1, 0.2, 21)], true, false)
  assert.deepEqual([a.subtotal, a.vat_amount, a.total], [0.3, 0.06, 0.36])
  const b = calcTotals([it(1.333, 99.99, 21)], true, false)
  assert.deepEqual([b.subtotal, b.vat_amount, b.total], [133.29, 27.99, 161.28])
  assert.equal(lineAmount(it(1.333, 99.99, 21)), 133.29)
  const c = calcTotals([it(3, 33.33, 21)], true, false)
  assert.deepEqual([c.subtotal, c.vat_amount, c.total], [99.99, 21, 120.99])
  const storno = calcTotals([it(-1, 130.61, 21), it(-1, 76.81, 12), it(-1, 20.61, 21)], true, false)
  assert.deepEqual([storno.subtotal, storno.vat_amount, storno.total], [-228.03, -40.98, -269.01])
})

test('random invoices: every amount is whole haléře and base + VAT = total per row and overall', () => {
  let seed = 42
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 }
  for (let n = 0; n < 20000; n++) {
    const items = Array.from({ length: 1 + Math.floor(rnd() * 4) }, () => it(Math.round(rnd() * 9000 + 1) / 1000, Math.round(rnd() * 50000) / 100, [21, 12, 0][Math.floor(rnd() * 3)]))
    const r = calcTotals(items, true, false)
    for (const v of [r.subtotal, r.vat_amount, r.total]) assert.ok(isCents(v), String(v))
    assert.equal(cents(r.subtotal) + cents(r.vat_amount), cents(r.total))
    assert.equal(r.vatBreakdown.reduce((s, b) => s + cents(b.vat), 0), cents(r.vat_amount))
    assert.equal(r.vatBreakdown.reduce((s, b) => s + cents(b.base), 0), cents(r.subtotal))
    for (const b of r.vatBreakdown) {
      assert.equal(cents(b.vat), Math.floor((cents(b.base) * b.rate + 50) / 100))
      assert.equal(cents(b.base) + cents(b.vat), cents(b.total))
    }
  }
})

test('reverse charge and non-payer invoices carry no VAT', () => {
  for (const [vp, rc] of [[true, true], [false, false]]) {
    const r = calcTotals([it(2, 500, 21), it(1, 100, 12)], vp, rc)
    assert.deepEqual([r.subtotal, r.vat_amount, r.total], [1100, 0, 1100])
  }
})

test('VAT calculator is exact to the haléř (§ 37 a) and b) ZDPH)', () => {
  assert.deepEqual(plain(vatFromNet(21.5, 21)), { net: 21.5, vat: 4.52, gross: 26.02 })
  assert.deepEqual(plain(vatFromGross(25.06, 12)), { net: 22.37, vat: 2.69, gross: 25.06 })
  assert.deepEqual(plain(vatFromGross(12100, 21)), { net: 10000, vat: 2100, gross: 12100 })
  assert.deepEqual(plain(vatFromNet(0.1 + 0.2, 21)), { net: 0.3, vat: 0.06, gross: 0.36 })
  for (let c = 1; c <= 300000; c++) {
    for (const rate of [21, 12]) {
      assert.equal(cents(vatFromNet(c / 100, rate).vat), Math.floor((c * rate + 50) / 100))
      const num = c * rate, den = 100 + rate
      assert.equal(cents(vatFromGross(c / 100, rate).vat), Math.floor((2 * num + den) / (2 * den)))
    }
  }
})

const ctx = {
  locale: 'cs', formatLocale: 'cs-CZ', sender: COUNTRIES.CZ, client: COUNTRIES.CZ,
  t: (k, v = {}) => ({ vat: 'DPH', vatRow: `DPH (${v.rate} %)`, vatBase: 'Základ DPH', recapRate: 'Sazba', recapBase: 'Základ', recapVat: 'DPH', recapTotal: 'Celkem', amountDue: 'K úhradě', czkRecap: `Přepočet DPH na Kč · kurz ČNB ${v.rate}`, czkRecapMissing: `Přepočet DPH na Kč chybí (${v.currency})` })[k] ?? k,
  idLabels: () => ({ company: 'IČO', vat: 'DIČ' }),
  vatExemptNote: 'Neplátce DPH', reverseChargeNote: 'Daň odvede zákazník (přenesená daňová povinnost, § 92a zákona o DPH).',
}
const baseInvoice = { invoice_number: '2026-0042', invoice_type: 'faktura', issue_date: '2026-11-02', duzp: '2026-11-02', due_date: '2026-11-16', sender_name: 'Studio Lipová s.r.o.', sender_country: 'CZ', client_name: 'Pekárna U Mlýna', client_country: 'CZ', currency: 'CZK', vat_payer: true, reverse_charge: false, status: 'sent' }
const strip = html => html.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, '|').replace(/\s+/g, ' ').replace(/(\|\s*)+/g, '|')
const nb = s => s.replace(/[\u00a0\u202f]/g, ' ')

test('reverse-charge PDF prints no VAT rate and states that the customer pays the tax', () => {
  const items = [it(10, 1200, 21), it(1, 500, 12)]
  const t = calcTotals(items, true, true)
  const html = renderInvoiceHtml({ invoice: { ...baseInvoice, reverse_charge: true, ...t }, items, ctx })
  const text = nb(strip(html))
  assert.doesNotMatch(text, /\b21 %|\b12 %/)
  assert.doesNotMatch(html, /class="col-vat"/)
  assert.match(text, /Daň odvede zákazník/)
  assert.match(text, /K úhradě\|12 500,00 Kč/)
})

test('multi-rate PDF: VAT rows and recap match the stored totals', () => {
  const items = [it(1, 130.61, 21), it(1, 76.81, 12), it(1, 20.61, 21)]
  const t = calcTotals(items, true, false)
  const text = nb(strip(renderInvoiceHtml({ invoice: { ...baseInvoice, ...t }, items, ctx })))
  assert.match(text, /Základ DPH\|228,03 Kč\|DPH \(12 %\)\|9,22 Kč\|DPH \(21 %\)\|31,76 Kč\|K úhradě\|269,01 Kč/)
  assert.match(text, /12 %\|76,81 Kč\|9,22 Kč\|86,03 Kč\|21 %\|151,22 Kč\|31,76 Kč\|182,98 Kč/)
})

test('foreign-currency PDF: CZK recap is internally consistent, missing ČNB rate is flagged', () => {
  const items = [it(1, 100, 21), it(1, 33.33, 12)]
  const t = calcTotals(items, true, false)
  const eur = { ...baseInvoice, currency: 'EUR', exchange_rate: 24.325, ...t }
  const text = nb(strip(renderInvoiceHtml({ invoice: eur, items, ctx })))
  // 33,33 € × 24,325 = 810,75 Kč → DPH 12 % = 97,29 Kč; 100 € → 2 432,50 Kč → DPH 21 % = 510,83 Kč
  assert.match(text, /12 %\|810,75 Kč\|97,29 Kč\|908,04 Kč\|21 %\|2 432,50 Kč\|510,83 Kč\|2 943,33 Kč\|Celkem\|3 243,25 Kč\|608,12 Kč\|3 851,37 Kč/)
  const missing = nb(strip(renderInvoiceHtml({ invoice: { ...eur, exchange_rate: null }, items, ctx })))
  assert.match(missing, /Přepočet DPH na Kč chybí \(EUR\)/)
  const draft = nb(strip(renderInvoiceHtml({ invoice: { ...eur, exchange_rate: null, status: 'draft' }, items, ctx })))
  assert.doesNotMatch(draft, /chybí/)
})

test('dashboard: VAT due by DUZP month, profit without VAT', () => {
  const toHome = (n, c) => (c === 'EUR' ? n * 25 : n)
  const inv = (o) => ({ invoice_type: 'faktura', status: 'sent', vat_payer: true, reverse_charge: false, currency: 'CZK', issue_date: '2026-11-03', duzp: '2026-11-03', subtotal: 1000, vat_amount: 210, total: 1210, ...o })
  const invoices = [
    inv({}), // unpaid, DUZP 11 → counts
    inv({ status: 'paid', duzp: '2026-10-31', issue_date: '2026-11-01' }), // DUZP October → not November
    inv({ invoice_type: 'zalohova' }), // proforma, not a tax document
    inv({ invoice_type: 'ddpp', status: 'paid', vat_amount: 42 }), // tax document for received advance
    inv({ status: 'draft' }),
    inv({ status: 'cancelled' }),
    inv({ reverse_charge: true, vat_amount: 0 }),
    inv({ currency: 'EUR', exchange_rate: 24.5, vat_amount: 10 }), // 245 Kč at ČNB rate on DUZP
    inv({ invoice_type: 'opravny', vat_amount: -21 }),
  ]
  assert.equal(vatDueForMonth(invoices, '2026-11', toHome), 210 + 42 + 245 - 21)
  assert.equal(vatDueForMonth(invoices, '2026-10', toHome), 210)
  const paid = [inv({ status: 'paid' }), inv({ status: 'paid', currency: 'EUR', subtotal: 100, total: 121 }), inv({ status: 'sent' })]
  assert.equal(netProfitExVat(paid, [{ amount: 300, currency: 'CZK' }], toHome), 1000 + 2500 - 300)
})

test('accounting export: lines add up to the document base, money rounds half up without float error', () => {
  const { isdocXml } = load('src/lib/accountingExport.ts')
  const items = [it(1.333, 99.99, 21), it(1, 1.005, 21), it(2, 0.1, 21)]
  const t = calcTotals(items, true, false)
  const xml = isdocXml({ ...baseInvoice, ...t, invoice_items: items })
  const lines = [...xml.matchAll(/<LineExtensionAmount>([-\d.]+)<\/LineExtensionAmount>/g)].map(m => cents(Number(m[1])))
  assert.deepEqual(lines, [13329, 101, 20])
  const exclusive = Number(xml.match(/<TaxExclusiveAmount>([-\d.]+)</)[1])
  assert.equal(lines.reduce((a, b) => a + b, 0), cents(exclusive))
  assert.match(xml, /<UnitPrice>1\.01<\/UnitPrice>/)
})

test('public invoice page shows negative (storno) VAT and hides rates under reverse charge', () => {
  const src = fs.readFileSync('src/app/[locale]/f/[token]/page.tsx', 'utf8')
  assert.match(src, /Number\(invoice\.vat_amount\) !== 0/)
  assert.match(src, /const showRates = invoice\.vat_payer && !invoice\.reverse_charge/)
  assert.match(src, /ctx\.reverseChargeNote/)
})
