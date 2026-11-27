import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import ts from 'typescript'

function compile(file, mocks = {}) {
  const module = { exports: {} }
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText
  vm.runInNewContext(code, {
    module, exports: module.exports,
    require: name => {
      if (Object.hasOwn(mocks, name)) return mocks[name]
      throw new Error(`Unexpected import: ${name}`)
    },
  })
  return module.exports
}

const iban = compile('src/lib/iban.ts')
const spayd = compile('src/lib/spayd.ts', { '@/lib/iban': iban })
const countries = compile('src/lib/countries.ts')
const invoiceQr = compile('src/lib/invoiceQr.ts', { '@/lib/countries': countries, '@/lib/spayd': spayd })

const CSAS = '19-2000145399/0800'
const CSAS_IBAN = 'CZ6508000000192000145399'

test('Czech account converts to a valid IBAN and rejects a bad checksum', () => {
  assert.equal(iban.accountToIban(CSAS), CSAS_IBAN)
  assert.equal(iban.accountToIban(' 19 - 2000145399 / 0800 '), CSAS_IBAN)
  assert.notEqual(iban.accountToIban('2000145399/0800'), CSAS_IBAN)
  assert.equal(iban.accountToIban('2000145399/0800')?.startsWith('CZ'), true)
  assert.equal(iban.validateIban('CZ65 0800 0000 1920 0014 5399'), CSAS_IBAN)
  assert.equal(iban.validateIban('cz6508000000192000145399'), CSAS_IBAN)
  assert.equal(iban.formatIban(CSAS_IBAN), 'CZ65 0800 0000 1920 0014 5399')
  assert.equal(iban.validateIban('CZ6508000000192000145398'), null)
  assert.equal(iban.accountToIban('19-2000145398/0800'), null)
  assert.equal(iban.accountInputError(''), 'empty')
  assert.equal(iban.accountInputError('123'), 'format')
  assert.equal(iban.accountInputError('19-2000145398/0800'), 'checksum')
  assert.equal(iban.accountInputError('CZ6508000000192000145398'), 'checksum')
  assert.equal(iban.accountInputError(CSAS), null)
})

test('buildSpayd follows the QR Platba format and skips empty optional fields', () => {
  assert.equal(spayd.buildSpayd({ iban: CSAS_IBAN }), 'SPD*1.0*ACC:CZ6508000000192000145399')
  assert.equal(
    spayd.buildSpayd({
      iban: 'CZ65 0800 0000 1920 0014 5399',
      amount: 24850,
      currency: 'CZK',
      variableSymbol: '2026042',
      message: 'Faktura 2026/042',
      dueDate: '2026-10-15',
      recipientName: 'Studio Pixel s.r.o.',
    }),
    'SPD*1.0*ACC:CZ6508000000192000145399*AM:24850.00*CC:CZK*DT:20261015*X-VS:2026042*MSG:Faktura 2026/042*RN:Studio Pixel s.r.o.',
  )
  assert.equal(spayd.buildSpayd({ iban: 'CZ6508000000192000145398' }), null)
  assert.equal(spayd.buildSpayd({ iban: CSAS_IBAN, amount: -1 }), null)
  assert.equal(spayd.buildSpayd({ iban: CSAS_IBAN, amount: 10, currency: 'KČ' }), null)
  assert.equal(spayd.buildSpayd({ iban: CSAS_IBAN, variableSymbol: 'AB12' }), null)
  assert.equal(spayd.buildSpayd({ iban: CSAS_IBAN, dueDate: '2026-02-30' }), null)
  assert.equal(spayd.buildSpayd({ iban: CSAS_IBAN, variableSymbol: ' 2026042 ' })?.includes('X-VS:2026042'), true)
})

test('SPAYD sanitizes the delimiter and keeps message and recipient name within the length limit', () => {
  const payload = spayd.buildSpayd({
    iban: CSAS_IBAN,
    message: 'A * B\nC'.padEnd(80, 'x'),
    recipientName: 'Název společnosti, který je delší než pětatřicet znaků',
  })
  assert.equal(payload.startsWith('SPD*1.0*ACC:'), true)
  assert.equal((payload.match(/\*/g) || []).length, 4)
  assert.match(payload, /\*MSG:A B C/)
  const message = payload.split('*').find(part => part.startsWith('MSG:')).slice(4)
  const name = payload.split('*').find(part => part.startsWith('RN:')).slice(3)
  assert.equal(message.length, 60)
  assert.equal(name.length, 35)
})

test('Invoice QR payload keeps the historical field order, including an empty variable symbol', () => {
  assert.equal(
    invoiceQr.buildQrPayload({
      sender_iban: 'CZ65 0800 0000 1920 0014 5399',
      sender_country: 'CZ',
      total: 24850,
      currency: 'CZK',
      invoice_number: '2026/042',
      variable_symbol: '2026042',
    }),
    'SPD*1.0*ACC:CZ6508000000192000145399*AM:24850.00*CC:CZK*X-VS:2026042*MSG:Faktura 2026/042',
  )
  assert.equal(
    invoiceQr.buildQrPayload({
      sender_iban: CSAS_IBAN,
      sender_country: 'CZ',
      total: 100,
      currency: 'CZK',
      invoice_number: '2026-001',
    }),
    'SPD*1.0*ACC:CZ6508000000192000145399*AM:100.00*CC:CZK*X-VS:*MSG:Faktura 2026-001',
  )
})

test('Downloadable invoice templates exist as PDF, Word and Excel files', () => {
  const source = fs.readFileSync('src/components/tools/InvoiceTemplateDownloads.tsx', 'utf8')
  const hrefs = [...source.matchAll(/href: '(\/blog\/vzory\/[^']+)'/g)].map(match => match[1])
  assert.equal(hrefs.length, 9)
  assert.equal(new Set(hrefs).size, 9)
  for (const href of hrefs) {
    const bytes = fs.readFileSync(path.join('public', href))
    if (href.endsWith('.pdf')) assert.equal(bytes.subarray(0, 4).toString(), '%PDF', href)
    else assert.equal(bytes.subarray(0, 2).toString(), 'PK', href)
  }
})
