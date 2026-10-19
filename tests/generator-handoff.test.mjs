import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'

// Exercise the real browser-bound modules without Next, Clerk, credentials or a database.
const sourceNames = ['auth/return-to', 'forms/form-cache', 'forms/invoice-transfer']
const compiled = new Map(sourceNames.map(name => [name, ts.transpileModule(fs.readFileSync(`src/lib/${name}.ts`, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
}).outputText]))
const instant = 1_800_000_000_000
const ownerA = 'a'.repeat(64), ownerB = 'b'.repeat(64)
const transferId = '11111111-1111-4111-8111-111111111111'
const transferKey = id => `fakturo:invoice-transfer:v1:${id}`
const generatorKey = scope => `fakturo:generator-draft:v1:${scope ?? 'public'}`
const plain = value => JSON.parse(JSON.stringify(value))
function storage() {
  const values = new Map()
  return {
    get length() { return values.size },
    key: index => [...values.keys()][index] ?? null,
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
  }
}
function runtime({ cache = storage(), browser = true, deniedGetter = false, randomUUID = null } = {}) {
  let now = instant, serial = 0
  const modules = new Map()
  const environment = {
    Date: class extends Date { static now() { return now } },
    crypto: { randomUUID: randomUUID ?? (() => `11111111-1111-4111-8111-${String(++serial).padStart(12, '0')}`) },
  }
  if (browser) environment.window = deniedGetter ? Object.defineProperty({}, 'localStorage', { get() { throw Error('Storage access denied') } }) : { localStorage: cache }
  function load(name) {
    if (modules.has(name)) return modules.get(name).exports
    const module = { exports: {} }
    modules.set(name, module)
    const require = specifier => {
      if (specifier === '@/lib/auth/return-to') return load('auth/return-to')
      if (specifier === './form-cache') return load('forms/form-cache')
      throw Error(`Unexpected dependency: ${specifier}`)
    }
    vm.runInNewContext(compiled.get(name), { ...environment, module, exports: module.exports, require }, { filename: `${name}.js` })
    return module.exports
  }
  return { ...load('auth/return-to'), ...load('forms/invoice-transfer'), cache, setNow: value => { now = value } }
}
function invoice() {
  return {
    invoice_type: 'zalohova',
    sender_name: 'Žluťoučký dodavatel s.r.o.', sender_address: 'Dlouhá 12', sender_city: 'Praha', sender_zip: '110 00', sender_country: 'CZ',
    sender_ico: '12345678', sender_dic: 'CZ12345678', sender_bank: '123456789/0100', sender_iban: 'CZ6508000000192000145399', sender_email: 'dodavatel@example.test', sender_phone: '+420 123 456 789',
    sender_logo_url: 'https://example.test/logo.png', sender_business_registry: 'Městský soud v Praze, C 123', sender_web: 'https://example.test',
    client_name: 'Österreichischer Kunde GmbH', client_address: 'Wiener Straße 1', client_city: 'Wien', client_zip: '1010', client_country: 'AT', client_ico: '87654321', client_dic: 'ATU12345678', client_email: 'kunde@example.test',
    invoice_number: '2026-0015', issue_date: '2026-10-19', duzp: '2026-10-18', due_date: '2026-11-02', variable_symbol: '20260015', payment_method: 'bank_transfer', currency: 'EUR', vat_payer: true, reverse_charge: true,
    notes: 'Víceřádkové poznámky\nPřesná druhá řádka.', accent_color: '#0b7a48', language: 'de', correction_reason: 'Oprava objednávky',
    items: [{ description: 'Konzultace a návrh', quantity: 2.5, unit: 'hod', unit_price: 1234.56, vat_rate: 21 }, { description: 'Sleva', quantity: 1, unit: 'ks', unit_price: -150, vat_rate: 0 }],
  }
}

test('Auth handoff accepts only a canonical invoice-import target and strips supported locale prefixes', () => {
  const api = runtime()
  const target = `/invoices/new?generatorTransfer=${transferId}`
  assert.equal(api.isInvoiceTransferId(transferId), true)
  assert.equal(api.invoiceTransferTarget(transferId), target)
  for (const locale of ['', 'cs/', 'en/', 'de/', 'fr/', 'es/', 'it/', 'pl/', 'nl/', 'pt/', 'sk/']) {
    assert.equal(api.safeAuthReturnTo(`/${locale}invoices/new?generatorTransfer=${transferId}`), target)
  }
  for (const route of ['/sign-in', '/sign-up', '/sign-in/sso-callback']) {
    assert.equal(api.authReturnHref(route, target), `${route}?returnTo=${encodeURIComponent(target)}`)
    assert.equal(api.authReturnHref(route, '/clients'), route)
  }
})

test('Auth handoff rejects open redirects, encoded paths, extra parameters and malformed transfer identities', () => {
  const api = runtime()
  const path = `/invoices/new?generatorTransfer=${transferId}`
  for (const value of [null, {}, 1, '', '//attacker.test', `https://fakturo.online${path}`, `https://attacker.test${path}`, `\\attacker.test${path}`, `/\\attacker.test${path}`, `/${path}`, `/invoices/../invoices/new?generatorTransfer=${transferId}`, `/zz${path}`, `/EN${path}`, path + '&redirect=https://attacker.test', path + '?extra=1', path + '#fragment', path + '\n', path + '\t', `/invoices/new?generatorTransfer=${encodeURIComponent(transferId).replace(/1/, '%31')}`, `/invoices/new?generatorTransfer=${transferId}/extra`, `/invoices/new?generatorTransfer=${transferId.replace('-4', '-1')}`, '%2f%2fattacker.test', '/'.repeat(181)]) {
    assert.equal(api.safeAuthReturnTo(value), '/dashboard', String(value))
  }
  for (const value of [null, 'not-a-uuid', transferId + '/more', transferId.replace('-8', '-7')]) {
    assert.equal(api.isInvoiceTransferId(value), false)
    assert.equal(api.invoiceTransferTarget(value), '/dashboard')
  }
})

test('A complete generator invoice survives registration handoff without losing editable supplier, client, item or date data', () => {
  const api = runtime(), original = invoice()
  const id = api.createInvoiceTransfer(original, null)
  assert(api.isInvoiceTransferId(id))
  assert.deepEqual(plain(api.claimInvoiceTransfer(id, ownerA)), original)
  assert.deepEqual(plain(api.claimInvoiceTransfer(id, ownerA)), original, 'A reload may reclaim until the destination caches the form')
  assert.equal(api.claimInvoiceTransfer(id, ownerB), null, 'An anonymous invoice is bound to its first verified account')
  api.completeInvoiceTransfer(id, ownerB)
  assert(api.cache.getItem(transferKey(id)), 'An unrelated account cannot remove the transfer')
  api.completeInvoiceTransfer(id, ownerA)
  assert.equal(api.cache.getItem(transferKey(id)), null)
  assert.equal(api.claimInvoiceTransfer(id, ownerA), null)
})

test('Authenticated generator transfers remain scoped to their original account and reject unverified identities', () => {
  const api = runtime(), id = api.createInvoiceTransfer(invoice(), ownerA)
  assert.equal(api.claimInvoiceTransfer(id, ownerB), null)
  for (const badScope of [null, undefined, '', 'user_123', 'A'.repeat(64), 'a'.repeat(63)]) {
    assert.equal(api.claimInvoiceTransfer(id, badScope), null)
    if (badScope !== null) assert.equal(api.createInvoiceTransfer(invoice(), badScope), null)
    api.completeInvoiceTransfer(id, badScope)
  }
  assert.deepEqual(plain(api.claimInvoiceTransfer(id, ownerA)), invoice())
  assert.equal(api.claimInvoiceTransfer('../escape', ownerA), null)
})

test('Transfers expire at 30 minutes and claiming never extends the retention period', () => {
  const api = runtime(), id = api.createInvoiceTransfer(invoice(), null)
  api.setNow(instant + api.INVOICE_TRANSFER_TTL - 1)
  assert(api.claimInvoiceTransfer(id, ownerA))
  assert.equal(JSON.parse(api.cache.getItem(transferKey(id))).createdAt, instant)
  api.setNow(instant + api.INVOICE_TRANSFER_TTL)
  assert.equal(api.claimInvoiceTransfer(id, ownerA), null)
  assert.equal(api.cache.getItem(transferKey(id)), null)
})

test('Malformed, future-dated, oversized and injected transfer envelopes cannot restore server-owned fields', () => {
  const api = runtime()
  const envelope = () => ({ version: 1, scope: null, createdAt: instant, data: invoice() })
  for (const raw of ['{broken', 'x'.repeat(180_001), JSON.stringify({ ...envelope(), version: 2 }), JSON.stringify({ ...envelope(), scope: 'user_raw' }), JSON.stringify({ ...envelope(), createdAt: instant + 1 }), JSON.stringify({ ...envelope(), createdAt: 'yesterday' }), JSON.stringify({ ...envelope(), data: { ...invoice(), items: [{ description: 'Broken', unit: 'ks', quantity: '2', unit_price: 1, vat_rate: 0 }] } })]) {
    api.cache.setItem(transferKey(transferId), raw)
    assert.equal(api.claimInvoiceTransfer(transferId, ownerA), null)
  }
  const untrusted = invoice()
  Object.assign(untrusted, { id: 'server-record', user_id: 'other-account', status: 'paid', total: 123, public_token: 'secret', receipt_path: 'private/file.pdf' })
  untrusted.items[0].id = 'server-item'
  untrusted.items[0].invoice_id = 'server-invoice'
  const id = api.createInvoiceTransfer(untrusted, null)
  assert.deepEqual(plain(api.claimInvoiceTransfer(id, ownerA)), invoice())
})

test('Generator autosave restores incomplete forms independently for public visitors and verified accounts and expires after 24 hours', () => {
  const api = runtime(), publicForm = invoice(), ownForm = invoice(), otherForm = invoice()
  publicForm.client_name = ''; publicForm.items[0].description = ''; publicForm.items[0].unit_price = 0
  ownForm.notes = 'Account A only'
  otherForm.notes = 'Account B only'
  assert.equal(api.saveGeneratorDraft(publicForm, null), true)
  assert.equal(api.saveGeneratorDraft(ownForm, ownerA), true)
  assert.equal(api.saveGeneratorDraft(otherForm, ownerB), true)
  assert.deepEqual(plain(api.readGeneratorDraft(null)), publicForm)
  assert.deepEqual(plain(api.readGeneratorDraft(ownerA)), ownForm)
  assert.deepEqual(plain(api.readGeneratorDraft(ownerB)), otherForm)
  assert.equal(api.readGeneratorDraft('user_raw'), null)
  assert.equal(api.saveGeneratorDraft(invoice(), 'user_raw'), false)
  api.clearGeneratorDraft(ownerA)
  assert.equal(api.readGeneratorDraft(ownerA), null)
  assert(api.readGeneratorDraft(ownerB))
  api.setNow(instant + api.GENERATOR_DRAFT_TTL - 1)
  assert(api.readGeneratorDraft(null))
  api.setNow(instant + api.GENERATOR_DRAFT_TTL)
  assert.equal(api.readGeneratorDraft(null), null)
  assert.equal(api.cache.getItem(generatorKey(null)), null)
})

test('Disabled storage and quota failures keep the live generator usable and never claim an anonymous draft without persisting its account binding', () => {
  for (const options of [{ browser: false }, { deniedGetter: true }, { cache: { get length() { throw Error('Blocked') }, getItem() { throw Error('Blocked') }, setItem() { throw Error('Quota') }, removeItem() { throw Error('Blocked') } } }]) {
    const api = runtime(options)
    assert.equal(api.createInvoiceTransfer(invoice(), null), null)
    assert.equal(api.saveGeneratorDraft(invoice(), null), false)
    assert.equal(api.readGeneratorDraft(null), null)
    assert.equal(api.claimInvoiceTransfer(transferId, ownerA), null)
    assert.doesNotThrow(() => api.clearGeneratorDraft(null))
    assert.doesNotThrow(() => api.completeInvoiceTransfer(transferId, ownerA))
  }
  const cache = storage(), api = runtime({ cache }), id = api.createInvoiceTransfer(invoice(), null)
  cache.setItem = () => { throw Error('Quota') }
  assert.equal(api.claimInvoiceTransfer(id, ownerA), null)
  assert.equal(JSON.parse(cache.getItem(transferKey(id))).scope, null)
})

test('Abandoned transfers are bounded and expired transfers are removed during the next handoff', () => {
  const api = runtime()
  const old = api.createInvoiceTransfer(invoice(), null)
  api.setNow(instant + api.INVOICE_TRANSFER_TTL)
  const live = Array.from({ length: 7 }, () => api.createInvoiceTransfer(invoice(), null))
  assert.equal(api.cache.getItem(transferKey(old)), null)
  assert.equal(api.cache.length, 4)
  for (const id of live.slice(0, 3)) assert.equal(api.claimInvoiceTransfer(id, ownerA), null)
  for (const id of live.slice(-4)) assert(api.claimInvoiceTransfer(id, ownerA))
})


test('A completed transfer clears its matching anonymous source only after destination caching, and preserves newer independent drafts', () => {
  const api = runtime(), original = invoice()
  original.language = null
  api.saveGeneratorDraft(original, null)
  const id = api.createInvoiceTransfer({ ...original, language: 'cs' }, null)
  assert(api.claimInvoiceTransfer(id, ownerA))
  assert.deepEqual(plain(api.readGeneratorDraft(null)), original, 'Claiming alone cannot discard the original draft')
  api.completeInvoiceTransfer(id, ownerB)
  assert(api.readGeneratorDraft(null), 'Another account cannot clean up this source')
  api.completeInvoiceTransfer(id, ownerA)
  assert.equal(api.readGeneratorDraft(null), null, 'After successful destination caching, logging out cannot restore the imported public draft')

  api.setNow(instant + 10)
  api.saveGeneratorDraft(original, null)
  const nextId = api.createInvoiceTransfer({ ...original, language: 'cs' }, null)
  api.claimInvoiceTransfer(nextId, ownerA)
  api.setNow(instant + 20)
  const independent = { ...original, notes: 'New independent invoice in a second tab' }
  api.saveGeneratorDraft(independent, null)
  api.completeInvoiceTransfer(nextId, ownerA)
  assert.deepEqual(plain(api.readGeneratorDraft(null)), independent, 'A later independent public invoice must survive cleanup')

  const sameId = api.createInvoiceTransfer({ ...independent, language: 'cs' }, null)
  api.claimInvoiceTransfer(sameId, ownerA)
  api.setNow(instant + 30)
  api.clearGeneratorDraft(null)
  api.saveGeneratorDraft(independent, null)
  api.completeInvoiceTransfer(sameId, ownerA)
  assert.deepEqual(plain(api.readGeneratorDraft(null)), independent, 'A new source record must survive even when all editable fields match')
})

test('Re-verifying and flushing an unchanged generator draft does not change its source identity or retention time', () => {
  const api = runtime(), original = invoice()
  api.saveGeneratorDraft(original, null)
  const id = api.createInvoiceTransfer(original, null)
  api.setNow(instant + 100)
  api.saveGeneratorDraft(original, null)
  assert.equal(JSON.parse(api.cache.getItem(generatorKey(null))).createdAt, instant)
  api.claimInvoiceTransfer(id, ownerA)
  api.completeInvoiceTransfer(id, ownerA)
  assert.equal(api.readGeneratorDraft(null), null)
})
