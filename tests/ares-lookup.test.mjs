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
    URL, URLSearchParams, Date, Request, Response, Headers, Buffer, AbortController, AbortSignal,
    Map, Set, console, setTimeout, clearTimeout, fetch,
    ...context,
  })
  return module.exports
}

const ares = compile('src/lib/ares.ts')
const query = compile('src/lib/forms/client-query.ts')

const SAMPLE = {
  obchodniJmeno: 'Česká republika - Ministerstvo financí',
  dic: 'CZ00006947',
  pravniForma: '325',
  sidlo: { nazevUlice: 'Letenská', cisloDomovni: 525, cisloOrientacni: 15, psc: 11800, nazevObce: 'Praha' },
}

function jsonResponse(status, body) {
  return new Response(typeof body === 'string' ? body : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

test('IČO is normalized to 8 digits and the checksum is checked separately', () => {
  assert.equal(ares.normalizeIco('6947'), null)
  assert.equal(ares.normalizeIco('00006947'), '00006947')
  assert.equal(ares.normalizeIco('69 47'), null)
  assert.equal(ares.normalizeIco('006947'), '00006947')
  assert.equal(ares.icoChecksumValid('00006947'), true)
  assert.equal(ares.icoChecksumValid('00006948'), false)
  assert.equal(ares.icoChecksumValid('6947'), false)
})

test('ARES payload is parsed into a company record, including street number and legal form', () => {
  const company = ares.parseAresPayload(SAMPLE, '00006947')
  assert.deepEqual(JSON.parse(JSON.stringify(company)), {
    ico: '00006947',
    name: 'Česká republika - Ministerstvo financí',
    address: 'Letenská 525/15',
    city: 'Praha',
    zip: '118 00',
    dic: 'CZ00006947',
    legalForm: 'Organizační složka státu',
  })
  assert.equal(ares.parseAresPayload({ sidlo: {} }, '00006947'), null)
  assert.equal(ares.legalFormName('112'), 'Společnost s ručením omezeným')
  assert.equal(ares.legalFormName('999'), 'Právní forma 999')
})

test('lookupAres uses a mocked ARES response, caches a hit, and does not call ARES again', async () => {
  const calls = []
  const cache = new Map()
  const fetchFn = async (url) => {
    calls.push(url)
    assert.match(url, /\/ekonomicke-subjekty\/00006947$/)
    return jsonResponse(200, SAMPLE)
  }
  const first = await ares.lookupAres('006947', {
    fetch: fetchFn,
    now: () => 1_000,
    cache: { get: key => cache.get(key), set: (key, value) => cache.set(key, value) },
  })
  const second = await ares.lookupAres('00006947', {
    fetch: fetchFn,
    now: () => 1_000 + 60_000,
    cache: { get: key => cache.get(key), set: (key, value) => cache.set(key, value) },
  })
  assert.equal(first.ok, true)
  assert.equal(first.company.name, SAMPLE.obchodniJmeno)
  assert.equal(second.ok, true)
  assert.equal(calls.length, 1)
})

test('lookupAres caches a 404 briefly and does not cache an outage', async () => {
  const cache = new Map()
  const deps = (status, now) => ({
    fetch: async () => jsonResponse(status, { chyba: 'x' }),
    now: () => now,
    cache: { get: key => cache.get(key), set: (key, value) => cache.set(key, value) },
  })
  const missing = await ares.lookupAres('12345678', deps(404, 5_000))
  assert.equal(missing.ok, false)
  assert.equal(missing.error, 'not_found')
  let fetches = 0
  const cached = await ares.lookupAres('12345678', {
    fetch: async () => { fetches += 1; return jsonResponse(200, SAMPLE) },
    now: () => 5_000 + 60_000,
    cache: { get: key => cache.get(key), set: (key, value) => cache.set(key, value) },
  })
  assert.equal(cached.error, 'not_found')
  assert.equal(fetches, 0)

  const downCache = new Map()
  const down = await ares.lookupAres('11111111', {
    fetch: async () => jsonResponse(503, 'nope'),
    now: () => 1,
    cache: { get: key => downCache.get(key), set: (key, value) => downCache.set(key, value) },
  })
  assert.equal(down.ok, false)
  assert.equal(down.error, 'unavailable')
  const after = await ares.lookupAres('11111111', {
    fetch: async () => jsonResponse(200, SAMPLE),
    now: () => 2,
    cache: { get: key => downCache.get(key), set: (key, value) => downCache.set(key, value) },
  })
  assert.equal(after.ok, true)
})

test('lookupAres returns invalid for a malformed IČO and unavailable when the request fails', async () => {
  const invalidIco = await ares.lookupAres('abc')
  assert.equal(invalidIco.ok, false)
  assert.equal(invalidIco.error, 'invalid')
  const failed = await ares.lookupAres('00006947', { fetch: async () => { throw new Error('network') } })
  assert.equal(failed.ok, false)
  assert.equal(failed.error, 'unavailable')
})

function loadRoute({ allowed = true, lookup }) {
  return compile('src/app/api/ares/route.ts', {
    'next/server': require('next/server'),
    '@/lib/rateLimit': {
      checkRateLimit: async () => allowed,
      getClientIp: () => '203.0.113.10',
    },
    '@/lib/apiLocale': {
      apiT: async () => key => ({ tooManyRequests: 'too many requests', invalidCompanyId: 'invalid company id' }[key] ?? key),
    },
    '@/lib/ares': { lookupAres: lookup },
  })
}

test('ARES route maps lookup results and enforces the rate limit, without a real ARES call', async () => {
  const seen = []
  const ok = loadRoute({
    lookup: async ico => {
      seen.push(ico)
      return {
        ok: true,
        company: {
          ico: '00006947',
          name: 'Česká republika - Ministerstvo financí',
          address: 'Letenská 525/15',
          city: 'Praha',
          zip: '118 00',
          dic: 'CZ00006947',
          legalForm: 'Organizační složka státu',
        },
      }
    },
  })
  const success = await ok.GET(new Request('https://fakturo.online/api/ares?ico=00006947'))
  assert.equal(success.status, 200)
  assert.deepEqual(await success.json(), {
    name: 'Česká republika - Ministerstvo financí',
    address: 'Letenská 525/15',
    city: 'Praha',
    zip: '118 00',
    dic: 'CZ00006947',
    legalForm: 'Organizační složka státu',
    ico: '00006947',
  })
  assert.deepEqual(seen, ['00006947'])

  const invalid = await loadRoute({ lookup: async () => ({ ok: false, error: 'invalid' }) })
    .GET(new Request('https://fakturo.online/api/ares?ico=1'))
  assert.equal(invalid.status, 400)
  assert.deepEqual(await invalid.json(), { error: 'invalid company id' })

  const missing = await loadRoute({ lookup: async () => ({ ok: false, error: 'not_found' }) })
    .GET(new Request('https://fakturo.online/api/ares?ico=00000000'))
  assert.equal(missing.status, 404)

  const down = await loadRoute({ lookup: async () => ({ ok: false, error: 'unavailable' }) })
    .GET(new Request('https://fakturo.online/api/ares?ico=00006947'))
  assert.equal(down.status, 503)

  const limited = await loadRoute({ allowed: false, lookup: async () => { throw new Error('should not lookup') } })
    .GET(new Request('https://fakturo.online/api/ares?ico=00006947'))
  assert.equal(limited.status, 429)
  assert.deepEqual(await limited.json(), { error: 'too many requests' })
})

test('Company invoice link fills the generator query without exposing secrets', () => {
  const href = query.companyInvoiceHref({
    name: 'Studio Pixel s.r.o.',
    address: 'Vinohradská 48',
    city: 'Praha 3',
    zip: '130 00',
    dic: 'CZ31415926',
    ico: '31415926',
  })
  assert.equal(href.startsWith('/faktura-online-zdarma?'), true)
  const params = new URLSearchParams(href.split('?')[1])
  assert.equal(params.get('client_name'), 'Studio Pixel s.r.o.')
  assert.equal(params.get('client_ico'), '31415926')
  const form = query.applyClientQuery({
    client_name: '',
    client_address: '',
    client_city: '',
    client_zip: '',
    client_dic: '',
    client_ico: '',
    client_country: 'SK',
  }, params)
  assert.equal(form.client_name, 'Studio Pixel s.r.o.')
  assert.equal(form.client_country, 'CZ')
  assert.equal(query.applyClientQuery({
    client_name: 'Původní',
    client_address: 'A',
    client_city: 'B',
    client_zip: '1',
    client_dic: '',
    client_ico: '',
    client_country: 'CZ',
  }, new URLSearchParams()).client_name, 'Původní')
})
