import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import ts from 'typescript'
function load(file) {
  const filename = path.resolve(file)
  const module = { exports: {} }
  const source = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true },
  }).outputText
  vm.runInNewContext(source, {
    module,
    exports: module.exports,
    require: name => {
      if (name.startsWith('@/')) {
        const rel = `src/${name.slice(2)}`
        const hit = [`${rel}.ts`, `${rel}.tsx`, `${rel}/index.ts`].find(c => fs.existsSync(c))
        if (!hit) throw new Error(`Cannot resolve ${name}`)
        return load(hit)
      }
      if (name.startsWith('.')) {
        const rel = path.resolve(path.dirname(filename), name)
        const hit = [`${rel}.ts`, `${rel}.tsx`, `${rel}/index.ts`, rel].find(c => fs.existsSync(c))
        if (!hit) throw new Error(`Cannot resolve ${name} from ${file}`)
        return load(hit)
      }
      throw new Error(`Unexpected import ${name} from ${file}`)
    },
  }, { filename })
  return module.exports
}

test('Invoice QR payload stays a SPD 1.0 string and keeps an empty variable symbol', () => {
  const { formatSpayd } = load('src/lib/spayd.ts')
  const { buildQrPayload } = load('src/lib/invoiceQr.ts')
  const iban = 'CZ6508000000192000145399'
  const expected = `SPD*1.0*ACC:${iban}*AM:1210.00*CC:CZK*X-VS:*MSG:Faktura 2026/042`
  assert.equal(
    formatSpayd({ ACC: iban, AM: '1210.00', CC: 'CZK', 'X-VS': '', MSG: 'Faktura 2026/042' }),
    expected,
  )
  assert.equal(
    buildQrPayload({
      sender_iban: iban,
      sender_country: 'CZ',
      total: 1210,
      currency: 'CZK',
      invoice_number: '2026/042',
      variable_symbol: '',
    }),
    expected,
  )
  assert.equal(buildQrPayload({ sender_iban: null, sender_country: 'CZ', total: 1, currency: 'CZK', invoice_number: '1' }), null)
})

test('Czech account numbers convert to a valid IBAN and reject a bad checksum', () => {
  const { accountToIban, validateIban, accountInputError } = load('src/lib/iban.ts')
  assert.equal(accountToIban('19-2000145399/0800'), 'CZ6508000000192000145399')
  assert.equal(validateIban('CZ65 0800 0000 1920 0014 5399'), 'CZ6508000000192000145399')
  assert.equal(accountToIban('19-2000145398/0800'), null)
  assert.equal(accountInputError('19-2000145398/0800'), 'checksum')
  assert.equal(accountInputError(''), 'empty')
})

test('ARES IČO checksum and legal form names are checked without inventing a company', () => {
  const { normalizeIco, icoChecksumValid, legalFormName, parseAresPayload } = load('src/lib/ares.ts')
  assert.equal(normalizeIco('00000001'), '00000001')
  assert.equal(icoChecksumValid('00000001'), true)
  assert.equal(icoChecksumValid('00000000'), false)
  assert.equal(normalizeIco('123'), null)
  assert.equal(legalFormName('112'), 'Společnost s ručením omezeným')
  assert.equal(legalFormName('999'), 'Právní forma 999')
  assert.equal(parseAresPayload({}, '00000001'), null)
})

test('Downloadable invoice templates exist on disk and use fictional names', () => {
  const source = fs.readFileSync('src/components/tools/InvoiceTemplateDownloads.tsx', 'utf8')
  const hrefs = [...source.matchAll(/href: '(\/blog\/vzory\/[^']+)'/g)].map(match => match[1])
  const previews = [...source.matchAll(/src: '(\/blog\/vzory\/[^']+)'/g)].map(match => match[1])
  assert.equal(hrefs.length, 9)
  assert.equal(previews.length, 3)
  assert.ok(hrefs.some(href => href.endsWith('.pdf')))
  assert.ok(hrefs.some(href => href.endsWith('.docx')))
  assert.ok(hrefs.some(href => href.endsWith('.xlsx')))
  assert.doesNotMatch(source, /Bador/i)
  for (const href of [...hrefs, ...previews]) {
    const full = path.join('public', href.replace(/^\//, ''))
    assert.ok(fs.existsSync(full), href)
    const bytes = fs.readFileSync(full)
    assert.ok(bytes.length > 100, href)
    assert.equal(bytes.toString('latin1').toLowerCase().includes('bador'), false, href)
  }
})
