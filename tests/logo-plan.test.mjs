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
const PNG_BYTES = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13])
const JPEG_BYTES = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 16])
const WEBP_BYTES = Uint8Array.from([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50])
const SVG_BYTES = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')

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
    '@/lib/logoSources': logos,
  })
  return { api, uploads }
}

test('logo upload: Free denied, Start and Pro allowed', async () => {
  const file = new File([PNG_BYTES], 'logo.png', { type: 'image/png' })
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

async function upload(plan, file) {
  const { api, uploads } = uploadFixture(plan)
  const fd = new FormData(); fd.append('file', file)
  const res = await api.POST(new Request('https://fakturo.online/api/logo/upload', { method: 'POST', body: fd }))
  return { res, uploads, body: await res.json() }
}

test('logo upload accepts PNG, JPEG and WebP by their real bytes and stores the detected type', async () => {
  for (const [bytes, declared, ext, type] of [
    [PNG_BYTES, 'image/png', 'png', 'image/png'],
    [JPEG_BYTES, 'image/jpeg', 'jpg', 'image/jpeg'],
    [WEBP_BYTES, 'image/webp', 'webp', 'image/webp'],
    // A wrong or empty browser MIME does not matter; the content decides.
    [PNG_BYTES, '', 'png', 'image/png'],
  ]) {
    const { res, uploads } = await upload('start', new File([bytes], 'logo', { type: declared }))
    assert.equal(res.status, 200, type)
    assert.match(uploads[0].path, new RegExp(`^user_owner/\\d+\\.${ext}$`))
    assert.equal(uploads[0].opts.contentType, type)
  }
})

test('logo upload rejects SVG, SVG disguised as PNG, and other non-images without storing anything', async () => {
  for (const file of [
    new File([SVG_BYTES], 'logo.svg', { type: 'image/svg+xml' }),
    new File([SVG_BYTES], 'logo.png', { type: 'image/png' }),
    new File([new TextEncoder().encode('<html><script>x</script>')], 'logo.png', { type: 'image/png' }),
    new File([Uint8Array.from([1, 2, 3])], 'logo.jpg', { type: 'image/jpeg' }),
  ]) {
    const { res, uploads, body } = await upload('pro', file)
    assert.equal(res.status, 400, file.name)
    assert.equal(body.error, 'logoFormats')
    assert.equal(uploads.length, 0)
  }
})

test('logo upload enforces the 2 MB limit', async () => {
  const big = new Uint8Array(2 * 1024 * 1024 + 1); big.set(PNG_BYTES)
  const { res, uploads, body } = await upload('pro', new File([big], 'big.png', { type: 'image/png' }))
  assert.equal(res.status, 413)
  assert.equal(body.error, 'logoTooLarge')
  assert.equal(uploads.length, 0)
  const exact = new Uint8Array(2 * 1024 * 1024); exact.set(PNG_BYTES)
  assert.equal((await upload('pro', new File([exact], 'ok.png', { type: 'image/png' }))).res.status, 200)
})

test('logo picker and messages no longer offer SVG; existing SVG logo URLs still render', () => {
  assert.doesNotMatch(fs.readFileSync('src/components/SenderProfilesManager.tsx', 'utf8'), /image\/svg\+xml/)
  assert.doesNotMatch(fs.readFileSync('src/app/api/logo/upload/route.ts', 'utf8'), /svg\+xml/)
  for (const locale of ['cs', 'en', 'de', 'fr', 'es', 'it', 'pl', 'nl', 'pt', 'sk']) {
    assert.doesNotMatch(JSON.parse(fs.readFileSync(`src/i18n/messages/${locale}.json`, 'utf8')).api.logoFormats, /SVG/, locale)
  }
  assert.equal(logos.detectLogoImageType(SVG_BYTES), null)
  assert.equal(logos.isInvoiceLogoUrl(`${storageOrigin}/storage/v1/object/public/logos/user_owner/1.svg`, storageOrigin), true)
})
