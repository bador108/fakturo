import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import { createRequire } from 'node:module'
import ts from 'typescript'

const require = createRequire(import.meta.url)
const storageOrigin = 'https://fakturo-audit.supabase.co'
const logoUrl = `${storageOrigin}/storage/v1/object/public/logos/user_owner/123.png`
const otherLogo = `${storageOrigin}/storage/v1/object/public/logos/user_owner/999.png`
const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: storageOrigin, NODE_ENV: 'development' }

function compile(file, mocks = {}, context = {}) {
  const module = { exports: {} }
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText
  vm.runInNewContext(code, {
    module, exports: module.exports,
    require: name => name === '@/lib/runtime-log' ? { logRuntimeError() {} } : Object.hasOwn(mocks, name) ? mocks[name] : require(name),
    URL, Date, Request, Response, Headers, File, Buffer, console, process: { env, cwd: () => process.cwd() }, ...context,
  })
  return module.exports
}

const countries = compile('src/lib/countries.ts')
const logos = compile('src/lib/logoSources.ts')
const accountInput = compile('src/lib/accountInput.ts', { '@/lib/countries': countries, '@/lib/logoSources': logos })
const pricing = compile('src/lib/pricing.ts')
const json = (body, init) => Response.json(body, init)

test('pricing FEATURES: logo starts at Start, templates/recurring stay Pro', () => {
  const logo = pricing.FEATURES.find(f => f.key === 'logo')
  assert.equal(logo.from, 'start')
  assert.equal(pricing.FEATURES.find(f => f.key === 'templates').from, 'pro')
  assert.equal(pricing.FEATURES.find(f => f.key === 'recurring').from, 'pro')
  assert.equal(pricing.featuresFor('start').find(f => f.text === 'Logo na faktuře').included, true)
  assert.equal(pricing.featuresFor('free').find(f => f.text === 'Logo na faktuře').included, false)
})

function uploadFixture(plan) {
  const uploads = []
  const db = {
    from(table) {
      if (table === 'users') {
        return { select() { return this }, eq() { return this }, single: async () => ({ data: { plan, email: 'o@test' }, error: null }) }
      }
      throw new Error(table)
    },
    storage: {
      from() {
        return {
          upload: async (path, file, opts) => { uploads.push({ path, opts }); return { error: null } },
          getPublicUrl: path => ({ data: { publicUrl: `${storageOrigin}/storage/v1/object/public/logos/${path}` } }),
        }
      },
    },
  }
  const api = compile('src/app/api/logo/upload/route.ts', {
    '@clerk/nextjs/server': { auth: async () => ({ userId: 'user_owner' }) },
    'next/server': { NextResponse: { json } },
    '@/lib/supabase': { createServiceClient: () => db },
    '@/lib/stripe': { getEffectivePlan: v => v },
    '@/lib/plan': { isPaid: p => p === 'start' || p === 'pro', isPro: p => p === 'pro' },
    '@/lib/apiLocale': { apiT: async () => key => key },
  })
  return { api, uploads }
}

test('logo upload: Free denied, Start and Pro allowed', async () => {
  const file = new File([Uint8Array.from([1, 2, 3])], 'logo.png', { type: 'image/png' })
  const fd = () => { const f = new FormData(); f.append('file', file); return f }

  for (const plan of ['free']) {
    const { api, uploads } = uploadFixture(plan)
    const res = await api.POST(new Request('https://fakturo.online/api/logo/upload', { method: 'POST', body: fd() }))
    assert.equal(res.status, 403)
    assert.equal((await res.json()).code, 'START_REQUIRED')
    assert.equal(uploads.length, 0)
  }
  for (const plan of ['start', 'pro']) {
    const { api, uploads } = uploadFixture(plan)
    const res = await api.POST(new Request('https://fakturo.online/api/logo/upload', { method: 'POST', body: fd() }))
    assert.equal(res.status, 200, plan)
    assert.equal(uploads.length, 1)
  }
})

test('sender-profiles POST: Free cannot forge logo_url; Start can; multi-profile still Pro', async () => {
  const profile = {
    name: 'ABC s.r.o.', address: 'Vlastní 10', city: 'Praha', zip: '11000', country: 'CZ',
    ico: '12345678', dic: '', email: '', phone: '', notes: '',
    bank_account: '123456/0100', iban: 'CZ6508000000192000145399', accent_color: '#16a34a',
    logo_url: logoUrl, business_registry: '', web: '', is_default: true,
  }
  delete profile.notes

  function fixture(plan, count = 0) {
    const writes = []
    const db = {
      from(table) {
        const chain = {
          insert(row) { writes.push(row); return chain },
          select() { return chain },
          eq() { return chain },
          single: async () => ({ data: table === 'users' ? { plan, email: 'o@test' } : writes.at(-1), error: null }),
          then: resolve => resolve({ count, error: null }),
        }
        return chain
      },
    }
    const api = compile('src/app/api/sender-profiles/route.ts', {
      '@clerk/nextjs/server': { auth: async () => ({ userId: 'user_owner' }) },
      'next/server': { NextResponse: { json } },
      '@/lib/supabase': { createServiceClient: () => db },
      '@/lib/accountInput': accountInput,
      '@/lib/stripe': { getEffectivePlan: v => v },
      '@/lib/plan': { isPaid: p => p === 'start' || p === 'pro', isPro: p => p === 'pro' },
      '@/lib/apiLocale': { apiT: async () => key => key },
    })
    return { api, writes }
  }

  const free = fixture('free')
  assert.equal((await free.api.POST(new Request('https://x/api', { method: 'POST', body: JSON.stringify(profile) }))).status, 403)
  assert.equal(free.writes.length, 0)

  const start = fixture('start')
  assert.equal((await start.api.POST(new Request('https://x/api', { method: 'POST', body: JSON.stringify(profile) }))).status, 201)
  assert.equal(start.writes.length, 1)

  // Start already has a profile → second profile still Pro-gated
  const startSecond = fixture('start', 1)
  const withoutLogo = { ...profile, logo_url: '' }
  const res = await startSecond.api.POST(new Request('https://x/api', { method: 'POST', body: JSON.stringify(withoutLogo) }))
  assert.equal(res.status, 403)
  assert.equal((await res.json()).code, 'PRO_REQUIRED')
})

test('PDF helper still accepts historical logo URLs regardless of plan', () => {
  assert.equal(logos.isInvoiceLogoUrl(logoUrl), true)
  assert.equal(logos.isPdfResourceAllowed(logoUrl, 'image'), true)
  assert.equal(logos.isInvoiceLogoUrl(otherLogo), true)
})
