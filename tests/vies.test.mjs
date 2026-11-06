import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import { createRequire } from 'node:module'
import ts from 'typescript'

const require = createRequire(import.meta.url)

function compile(file, mocks = {}, context = {}) {
  const module = { exports: {} }
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText
  vm.runInNewContext(code, {
    module, exports: module.exports,
    require: name => Object.hasOwn(mocks, name) ? mocks[name] : require(name),
    URL, Date, Request, Response, Headers, Buffer, AbortController, console, setTimeout, clearTimeout,
    process: { env: process.env },
    ...context,
  })
  return module.exports
}

const vies = compile('src/lib/vies.ts')

function soapValid({ country = 'DE', vat = '111', valid = true, name = 'ACME GmbH', address = 'Berlin' } = {}) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
  <soap:Body>
    <checkVatResponse xmlns="urn:ec.europa.eu:taxud:vies:services:checkVat:types">
      <countryCode>${country}</countryCode>
      <vatNumber>${vat}</vatNumber>
      <requestDate>2026-11-05+01:00</requestDate>
      <valid>${valid ? 'true' : 'false'}</valid>
      <name>${name}</name>
      <address>${address}</address>
    </checkVatResponse>
  </soap:Body>
</soap:Envelope>`
}

function soapFault(code) {
  return `<?xml version="1.0"?><soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"><soap:Body><soap:Fault><faultstring>${code}</faultstring></soap:Fault></soap:Body></soap:Envelope>`
}

test('parseVatId accepts EU prefixes and GR→EL, rejects junk', () => {
  const cz = vies.parseVatId('cz 12345678')
  assert.equal(cz?.countryCode, 'CZ')
  assert.equal(cz?.vatNumber, '12345678')
  const de = vies.parseVatId('123456789', 'DE')
  assert.equal(de?.countryCode, 'DE')
  assert.equal(de?.vatNumber, '123456789')
  const el = vies.parseVatId('123456789', 'GR')
  assert.equal(el?.countryCode, 'EL')
  assert.equal(el?.vatNumber, '123456789')
  assert.equal(vies.parseVatId('US123'), null)
  assert.equal(vies.parseVatId('CZ1'), null)
  assert.equal(vies.parseVatId(''), null)
})

test('checkVat returns valid from mocked SOAP (no real EC call)', async () => {
  const result = await vies.checkVat('DE', '111', {
    fetch: async (url, init) => {
      assert.match(url, /^https:\/\//)
      assert.equal(init.method, 'POST')
      assert.match(init.body, /<urn:countryCode>DE<\/urn:countryCode>/)
      assert.match(init.body, /<urn:vatNumber>111<\/urn:vatNumber>/)
      return new Response(soapValid(), { status: 200, headers: { 'Content-Type': 'text/xml' } })
    },
  })
  assert.equal(result.status, 'valid')
  assert.equal(result.name, 'ACME GmbH')
})

test('checkVat returns invalid when VIES says false', async () => {
  const result = await vies.checkVat('CZ', '00000000', {
    fetch: async () => new Response(soapValid({ country: 'CZ', vat: '00000000', valid: false, name: '---' }), { status: 200 }),
  })
  assert.equal(result.status, 'invalid')
  assert.equal(result.name, undefined)
})

test('INVALID_INPUT fault is distinct from unavailable', async () => {
  const result = await vies.checkVat('DE', '111', {
    fetch: async () => new Response(soapFault('INVALID_INPUT'), { status: 200 }),
  })
  assert.equal(result.status, 'invalid_input')
})

test('timeout / abort maps to unavailable TIMEOUT', async () => {
  const result = await vies.checkVat('DE', '111', {
    timeoutMs: 5,
    fetch: async (_url, init) => new Promise((_, reject) => {
      init.signal.addEventListener('abort', () => {
        const err = new Error('aborted')
        err.name = 'AbortError'
        reject(err)
      })
    }),
  })
  assert.equal(result.status, 'unavailable')
  assert.equal(result.fault, 'TIMEOUT')
})

test('SOAP fault SERVICE_UNAVAILABLE is unavailable and does not throw', async () => {
  const result = await vies.checkVat('DE', '111', {
    fetch: async () => new Response(soapFault('SERVICE_UNAVAILABLE'), { status: 200 }),
  })
  assert.equal(result.status, 'unavailable')
  assert.equal(result.fault, 'SERVICE_UNAVAILABLE')
})

test('malformed / oversized SOAP is unavailable', async () => {
  const big = 'x'.repeat(vies.VIES_MAX_RESPONSE_BYTES + 10)
  assert.equal((await vies.checkVat('DE', '111', { fetch: async () => new Response(big, { status: 200 }) })).status, 'unavailable')
  assert.equal(vies.parseViesSoapResponse('<not-soap/>').status, 'unavailable')
})

test('local invalid input never calls fetch', async () => {
  let called = 0
  const result = await vies.checkVat('XX', '1', { fetch: async () => { called++; return new Response('') } })
  assert.equal(result.status, 'invalid_input')
  assert.equal(called, 0)
})

test('API route: valid / invalid_input / rate limit / race-safe second deny', async () => {
  let rateCalls = 0
  const rateLimit = {
    checkRateLimit: async () => { rateCalls++; return rateCalls === 1 },
    getClientIp: () => '203.0.113.10',
  }
  const mocks = {
    '@/lib/rateLimit': rateLimit,
    '@/lib/apiLocale': { apiT: async () => key => key },
    '@/lib/vies': {
      parseVatId: vies.parseVatId,
      checkVat: async (country, vat) => ({ status: 'valid', countryCode: country, vatNumber: vat, name: 'ACME' }),
    },
  }
  const { GET } = compile('src/app/api/vies/route.ts', mocks, { Response })
  // patch NextResponse.json
  const api = compile('src/app/api/vies/route.ts', {
    ...mocks,
    'next/server': { NextResponse: { json: (body, init) => Response.json(body, init) } },
  })

  const ok = await api.GET(new Request('https://fakturo.online/api/vies?vat=DE123456789'))
  assert.equal(ok.status, 200)
  assert.equal((await ok.json()).status, 'valid')

  const bad = await api.GET(new Request('https://fakturo.online/api/vies?vat=NOPE'))
  // rate limit allows only first call — second is 429 before parse... actually second call hits rate limit
  assert.equal(bad.status, 429)

  // fresh limiter for invalid input
  rateCalls = 0
  const api2 = compile('src/app/api/vies/route.ts', {
    '@/lib/rateLimit': { checkRateLimit: async () => true, getClientIp: () => '203.0.113.11' },
    '@/lib/apiLocale': { apiT: async () => key => key },
    '@/lib/vies': vies,
    'next/server': { NextResponse: { json: (body, init) => Response.json(body, init) } },
  })
  const invalid = await api2.GET(new Request('https://fakturo.online/api/vies?vat=XX1'))
  assert.equal(invalid.status, 400)
  assert.equal((await invalid.json()).code, 'INVALID_INPUT')
})
