import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import { createRequire } from 'node:module'
import ts from 'typescript'
import * as unpdf from 'unpdf'

const require = createRequire(import.meta.url)
function compile(file, mocks = {}) {
  const module = { exports: {} }
  const source = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  vm.runInNewContext(source, { module, exports: module.exports, require: name => {
    if (name in mocks) return mocks[name]
    throw new Error(`Unexpected dependency: ${name}`)
  }, console })
  return module.exports
}
const parseUtils = compile('src/lib/import/parse-utils.ts')
const parser = compile('src/lib/import/pdf-invoice.ts', { './parse-utils': parseUtils })
const reader = compile('src/lib/import/pdf-text.ts', { unpdf })

const fixture = name => new Uint8Array(fs.readFileSync(`tests/fixtures/pdf-invoices/${name}.pdf`))
const parseFixture = async (name, options) => parser.parsePdfInvoiceText(await reader.extractPdfText(fixture(name)), options)

test('PDF ve stylu iDokladu: přečte číslo, data, odběratele, částky a VS', async () => {
  const { hasText, fields } = await parseFixture('idoklad-style', { ownIco: '12345679' })
  assert.equal(hasText, true)
  assert.deepEqual({ ...fields }, {
    invoice_number: '2026000042', issue_date: '2026-11-03', due_date: '2026-11-17',
    client_name: 'Modřínová lahůdka s.r.o.', client_ico: '24681351', client_dic: 'CZ24681351',
    subtotal: 10000, vat_amount: 2100, total: 12100, currency: 'CZK', variable_symbol: '2026000042',
  })
})

test('PDF ve stylu Fakturoidu: odběratel je před dodavatelem a čte se správný blok', async () => {
  const { fields } = await parseFixture('fakturoid-style')
  assert.equal(fields.invoice_number, 'FV-2026-0017')
  assert.equal(fields.issue_date, '2026-10-05')
  assert.equal(fields.due_date, '2026-10-19')
  assert.equal(fields.client_name, 'Studio Kamínek, s.r.o.')
  assert.equal(fields.client_ico, '31415920')
  assert.equal(fields.client_dic, 'CZ31415920')
  assert.equal(fields.total, 4840)
  assert.equal(fields.currency, 'CZK')
  assert.equal(fields.variable_symbol, '202600017')
  // Rozpis základu a DPH na dokladu není, tak se nevymýšlí
  assert.equal('subtotal' in fields, false)
  assert.equal('vat_amount' in fields, false)
})

test('faktura v eurech bez IČO odběratele: IČO zůstane prázdné, DIČ ze zahraničí se přečte', async () => {
  const { fields } = await parseFixture('eur-no-ico', { ownIco: '12345679' })
  assert.equal(fields.invoice_number, '2026-17')
  assert.equal(fields.issue_date, '2026-09-12')
  assert.equal(fields.due_date, '2026-09-26')
  assert.equal(fields.client_name, 'Alpenblick GmbH')
  assert.equal('client_ico' in fields, false)
  assert.equal(fields.client_dic, 'ATU12345678')
  assert.equal(fields.total, 1250)
  assert.equal(fields.currency, 'EUR')
  assert.equal(fields.variable_symbol, '202617')
})

test('naskenované PDF bez textu: nic se nepřečte, žádné údaje', async () => {
  const text = await reader.extractPdfText(fixture('scanned'))
  assert.equal(text.trim(), '')
  assert.deepEqual(JSON.parse(JSON.stringify(parser.parsePdfInvoiceText(text))), { hasText: false, fields: {} })
})

test('poškozený soubor vrátí prázdný text místo chyby', async () => {
  assert.equal(await reader.extractPdfText(new TextEncoder().encode('%PDF-1.4 tohle není PDF')), '')
})

test('údaje, které se nedají jistě přiřadit, se nedoplňují', () => {
  // Pod nadpisem odběratele jsou údaje uživatele samotného (sloupce se promíchaly) → nic nebereme
  const text = 'Faktura č. 77\nOdběratel\nTruhlářství Vlček\nIČ: 12345679\nCelkem k úhradě: 500,00 Kč'
  const { fields } = parser.parsePdfInvoiceText(text, { ownIco: '12345679' })
  assert.equal('client_name' in fields, false)
  assert.equal('client_ico' in fields, false)
  assert.equal(fields.total, 500)
  // Základ a DPH, které spolu s celkem nesedí, se zahodí
  const odd = parser.parsePdfInvoiceText('Faktura č. 9\nZáklad daně 100,00 Kč\nDPH 21 % 5,00 Kč\nCelkem k úhradě 121,00 Kč')
  assert.equal('subtotal' in odd.fields, false)
  assert.equal('vat_amount' in odd.fields, false)
})

test('věta „Dodavatel není plátcem DPH“ není nadpis a "Celkem s DPH" se nebere jako DPH', () => {
  const text = 'Faktura 2026-3\nDodavatel není plátcem DPH.\nOdběratel\nNovák Jan\nCelkem s DPH 4 840,00 Kč\nCelkem 4 840,00 Kč'
  const { fields } = parser.parsePdfInvoiceText(text)
  assert.equal(fields.client_name, 'Novák Jan')
  assert.equal('vat_amount' in fields, false)
  assert.equal(fields.total, 4840)
})

test('kontrolní součet IČO', () => {
  assert.equal(parser.isValidCzIco('12345679'), true)
  assert.equal(parser.isValidCzIco('12345678'), false)
  assert.equal(parser.isValidCzIco('1234'), false)
})

const form = compile('src/lib/import/pdf-form.ts', { './parse-utils': parseUtils })
const fmt = n => n.toFixed(2).replace('.', ',')

test('formulář: co parser nenašel, je prázdné a povinné; základ a DPH se posílají jen společně', () => {
  const { form: values, recognized } = form.formFromFields({ invoice_number: 'A-1', total: 1210, currency: 'CZK', client_name: 'Nový s.r.o.' }, fmt)
  assert.deepEqual([...recognized].sort(), ['client_name', 'currency', 'invoice_number', 'total'])
  assert.equal(values.total, '1210,00')
  assert.equal(values.issue_date, '')
  assert.deepEqual([...form.missingFields(values)].sort(), ['due_date', 'issue_date'])
  const filled = { ...values, issue_date: '2026-01-05', due_date: '2026-01-19' }
  assert.deepEqual([...form.missingFields(filled)], [])
  assert.equal('subtotal' in form.payloadFromForm(filled), false)
  const split = form.payloadFromForm({ ...filled, subtotal: '1 000,00', vat_amount: '210' })
  assert.deepEqual([split.subtotal, split.vat_amount, split.total], [1000, 210, 1210])
  assert.equal('vat_amount' in form.payloadFromForm({ ...filled, vat_amount: '210' }), false)
  // Nečitelná částka nebo neúplné datum nejdou uložit
  assert.deepEqual([...form.missingFields({ ...filled, total: 'abc', issue_date: '5. 1.' })].sort(), ['issue_date', 'total'])
})
