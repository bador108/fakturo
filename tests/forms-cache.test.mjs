import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import ts from 'typescript'

const build = fs.mkdtempSync(path.join(os.tmpdir(), 'fakturo-forms-test-'))
after(() => fs.rmSync(build, { recursive: true, force: true }))
const require = createRequire(import.meta.url)
for (const name of ['form-cache', 'form-copy']) {
  const source = fs.readFileSync(`src/lib/forms/${name}.ts`, 'utf8')
  fs.writeFileSync(path.join(build, `${name}.cjs`), ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)
}
const { FORM_CACHE_TTL, formCacheKey, formFingerprint, saveFormCache, readFormCache, clearFormCache, sanitizeInvoiceFormData, sanitizeExpenseWorkspace } = require(path.join(build, 'form-cache.cjs'))
const { formDraftCopy } = require(path.join(build, 'form-copy.cjs'))
const ownerA = 'a'.repeat(64), ownerB = 'b'.repeat(64)
const now = 1_800_000_000_000
function storage() {
  const entries = new Map()
  return { getItem: key => entries.get(key) ?? null, setItem: (key, value) => entries.set(key, value), removeItem: key => entries.delete(key) }
}
function invoice() {
  const strings = ['sender_name', 'sender_address', 'sender_city', 'sender_zip', 'sender_country', 'sender_ico', 'sender_dic', 'sender_bank', 'sender_iban', 'sender_email', 'sender_phone', 'sender_logo_url', 'sender_business_registry', 'sender_web', 'client_name', 'client_address', 'client_city', 'client_zip', 'client_country', 'client_ico', 'client_dic', 'client_email', 'invoice_number', 'issue_date', 'duzp', 'due_date', 'variable_symbol', 'notes']
  return { ...Object.fromEntries(strings.map(key => [key, ''])), invoice_type: 'faktura', currency: 'CZK', payment_method: 'bank_transfer', vat_payer: false, reverse_charge: false, client_name: 'Private Customer', notes: 'Still being written…', items: [{ description: 'Consultation', unit: 'h', quantity: 1.5, unit_price: 1000.5, vat_rate: 21 }], accent_color: '#059669', language: 'cs' }
}
function expense() {
  return { form: { date: '', vendor: 'Vendor not finished', description: '', amount: '1,', currency: 'CZK', category: '', vat_claimable: false }, quickText: 'Pending receipt description', showForm: true, editingId: null, editBase: '', receiptAttached: true }
}

test('Invoice recovery preserves incomplete editable data and excludes server-owned fields', () => {
  const cache = storage()
  const source = { ...invoice(), user_id: 'other-account', id: 'server-id', status: 'paid', total: 1, receipt_path: 'private/receipt', items: [{ ...invoice().items[0], id: 'server-item-id', invoice_id: 'server-invoice-id', total: 1 }] }
  assert(saveFormCache(cache, ownerA, 'invoice:new', 'initial', source, sanitizeInvoiceFormData, now))
  const restored = readFormCache(cache, ownerA, 'invoice:new', 'initial', sanitizeInvoiceFormData, now + 1000)
  assert.equal(restored.state, 'restored')
  assert.equal(restored.value.client_name, 'Private Customer')
  assert.equal(restored.value.notes, 'Still being written…')
  assert.deepEqual(restored.value.items, invoice().items)
  for (const forbidden of ['id', 'user_id', 'status', 'total', 'receipt_path']) assert(!Object.hasOwn(restored.value, forbidden))
  clearFormCache(cache, ownerA, 'invoice:new')
  assert.equal(readFormCache(cache, ownerA, 'invoice:new', 'initial', sanitizeInvoiceFormData, now), null)
})

test('Account and record boundaries reject copied or mismatched stored envelopes', () => {
  const cache = storage()
  saveFormCache(cache, ownerA, 'invoice:new', 'initial', invoice(), sanitizeInvoiceFormData, now)
  const keyA = formCacheKey(ownerA, 'invoice:new'), keyB = formCacheKey(ownerB, 'invoice:new')
  assert.notEqual(keyA, keyB)
  assert.equal(readFormCache(cache, ownerB, 'invoice:new', 'initial', sanitizeInvoiceFormData, now), null)
  cache.setItem(keyB, cache.getItem(keyA))
  assert.equal(readFormCache(cache, ownerB, 'invoice:new', 'initial', sanitizeInvoiceFormData, now), null)
  assert.equal(cache.getItem(keyB), null)
  const otherRecord = formCacheKey(ownerA, 'invoice:other')
  cache.setItem(otherRecord, cache.getItem(keyA))
  assert.equal(readFormCache(cache, ownerA, 'invoice:other', 'initial', sanitizeInvoiceFormData, now), null)
  assert.equal(formCacheKey('raw-user-id', 'invoice:new'), null)
  assert.equal(formCacheKey(ownerA, '../invoice:new'), null)
})

test('A day-old draft expires without extending its original timestamp on reads', () => {
  const cache = storage()
  saveFormCache(cache, ownerA, 'invoice:new', 'initial', invoice(), sanitizeInvoiceFormData, now)
  const key = formCacheKey(ownerA, 'invoice:new')
  assert(readFormCache(cache, ownerA, 'invoice:new', 'initial', sanitizeInvoiceFormData, now + FORM_CACHE_TTL - 1))
  assert.equal(JSON.parse(cache.getItem(key)).updatedAt, now)
  assert.equal(readFormCache(cache, ownerA, 'invoice:new', 'initial', sanitizeInvoiceFormData, now + FORM_CACHE_TTL), null)
  assert.equal(cache.getItem(key), null)
})

test('Corrupt, oversized, future-dated and unrecognized cache formats are discarded', () => {
  const cache = storage()
  const key = formCacheKey(ownerA, 'invoice:new')
  const envelope = { version: 1, scope: ownerA, record: 'invoice:new', baseline: 'initial', updatedAt: now, value: invoice() }
  for (const raw of ['{broken', ' '.repeat(220_001), JSON.stringify({ ...envelope, version: 2 }), JSON.stringify({ ...envelope, updatedAt: now + 60_001 }), JSON.stringify({ ...envelope, value: { client_name: 'Incomplete envelope' } })]) {
    cache.setItem(key, raw)
    assert.equal(readFormCache(cache, ownerA, 'invoice:new', 'initial', sanitizeInvoiceFormData, now), null)
    assert.equal(cache.getItem(key), null)
  }
})

test('A changed saved record blocks stale edits instead of overwriting current server data', () => {
  const cache = storage()
  const original = { id: 'invoice-id', updated_at: '2026-10-19T10:00:00Z', client_name: 'Original' }
  const changed = { ...original, updated_at: '2026-10-19T11:00:00Z', client_name: 'Saved elsewhere' }
  assert.equal(formFingerprint(original), formFingerprint({ ...original }))
  assert.notEqual(formFingerprint(original), formFingerprint(changed))
  saveFormCache(cache, ownerA, 'invoice:edit', formFingerprint(original), invoice(), sanitizeInvoiceFormData, now)
  assert.deepEqual(readFormCache(cache, ownerA, 'invoice:edit', formFingerprint(changed), sanitizeInvoiceFormData, now + 1), { state: 'conflict' })
  assert.equal(cache.getItem(formCacheKey(ownerA, 'invoice:edit')), null)
})

test('Invoice validation rejects invalid currencies, nonfinite amounts and oversized fields while allowing empty work in progress', () => {
  assert(sanitizeInvoiceFormData(invoice()))
  for (const invalid of [{ ...invoice(), currency: 'BTC' }, { ...invoice(), notes: 'x'.repeat(10_001) }, { ...invoice(), vat_payer: 'false' }, { ...invoice(), accent_color: 'url(evil)' }, { ...invoice(), items: [{ ...invoice().items[0], quantity: Infinity }] }, { ...invoice(), items: Array(201).fill(invoice().items[0]) }]) assert.equal(sanitizeInvoiceFormData(invalid), null)
})

test('Expense recovery keeps unfinished text and receipt reminder without storing attachment data', () => {
  const cache = storage()
  const source = { ...expense(), receipt: { name: 'private.pdf', content: 'secret bytes' }, receipt_path: 'private/path', form: { ...expense().form, user_id: 'different-account', total: 1 } }
  assert(saveFormCache(cache, ownerA, 'expense:workspace', 'initial', source, sanitizeExpenseWorkspace, now))
  const result = readFormCache(cache, ownerA, 'expense:workspace', 'initial', sanitizeExpenseWorkspace, now)
  assert.deepEqual(result.value, expense())
  assert(!JSON.stringify(result.value).includes('secret bytes'))
  assert.equal(sanitizeExpenseWorkspace({ ...expense(), editingId: '../private' }), null)
  assert.equal(sanitizeExpenseWorkspace({ ...expense(), form: { ...expense().form, currency: 'BTC' } }), null)
})

test('Unavailable storage and quota errors do not break live form editing', () => {
  const denied = { getItem() { throw new Error('SecurityError') }, setItem() { throw new Error('QuotaExceededError') }, removeItem() { throw new Error('SecurityError') } }
  for (const cache of [null, denied]) {
    assert.equal(saveFormCache(cache, ownerA, 'invoice:new', 'initial', invoice(), sanitizeInvoiceFormData, now), false)
    assert.equal(readFormCache(cache, ownerA, 'invoice:new', 'initial', sanitizeInvoiceFormData, now), null)
    assert.doesNotThrow(() => clearFormCache(cache, ownerA, 'invoice:new'))
  }
})

test('Draft status and receipt guidance cover all supported languages and safe locale fallbacks', () => {
  const keys = ['saved', 'restored', 'discard', 'receipt', 'unavailable', 'verifying', 'accountChanged', 'conflict']
  const locales = ['cs', 'en', 'de', 'fr', 'es', 'it', 'pl', 'nl', 'pt', 'sk']
  for (const locale of locales) {
    const copy = formDraftCopy(locale)
    for (const key of keys) assert.equal(typeof copy[key], 'string', `${locale}.${key}`)
    assert(copy.saved.includes('24'))
    assert.deepEqual(formDraftCopy(`${locale.toUpperCase()}-XX`), copy)
  }
  for (const locale of ['unknown', '__proto__', 'constructor', '']) assert.deepEqual(formDraftCopy(locale), formDraftCopy('cs'))
})
