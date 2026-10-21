import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import { createRequire } from 'node:module'
import ts from 'typescript'

const require = createRequire(import.meta.url)
const storageOrigin = 'https://fakturo-audit.supabase.co'
const logoUrl = `${storageOrigin}/storage/v1/object/public/logos/user_owner/123.png`
const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: storageOrigin, NODE_ENV: 'development' }
function compile(file, mocks = {}, context = {}) {
  const module = { exports: {} }
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText
  vm.runInNewContext(code, {
    module, exports: module.exports, require: name => name === '@/lib/runtime-log' ? { logRuntimeError() {} } : Object.hasOwn(mocks, name) ? mocks[name] : require(name),
    URL, Date, Request, Response, Headers, File, Buffer, console, process: { env, cwd: () => process.cwd() }, ...context,
  })
  return module.exports
}

const countries = compile('src/lib/countries.ts')
const logos = compile('src/lib/logoSources.ts')
const accountInput = compile('src/lib/accountInput.ts', { '@/lib/countries': countries, '@/lib/logoSources': logos })
const utils = compile('src/lib/utils.ts')
const json = (body, init) => Response.json(body, init)

function apiFixture(file, { userId = 'user_owner', plan = 'pro' } = {}) {
  const writes = [], filters = []
  const db = { from(table) {
    const chain = {
      insert(row) { writes.push({ table, action: 'insert', row }); return chain },
      update(row) { writes.push({ table, action: 'update', row }); return chain },
      select() { return chain },
      eq(field, value) { filters.push([table, field, value]); return chain },
      single: async () => ({ data: writes.at(-1)?.row ?? { plan, email: 'owner@example.test' }, error: null }),
      then: resolve => resolve({ count: 0, error: null }),
    }
    return chain
  } }
  const api = compile(file, {
    '@clerk/nextjs/server': { auth: async () => ({ userId }) },
    'next/server': { NextResponse: { json } },
    '@/lib/supabase': { createServiceClient: () => db },
    '@/lib/accountInput': accountInput,
    '@/lib/ensureUser': { ensureUser: async () => {} },
    '@/lib/plan': { getUserPlan: async () => plan, isPaid: p => p !== 'free', isPro: p => p === 'pro', FREE_CLIENT_LIMIT: 5 },
    '@/lib/stripe': { getEffectivePlan: value => value },
    '@/lib/apiLocale': { apiT: async () => key => key },
  })
  return { api, writes, filters }
}
const request = body => new Request('https://fakturo.online/api/audit', { method: 'POST', body: JSON.stringify(body) })
const params = { params: { id: 'own-record' } }
const client = { name: 'ABC s.r.o.', address: 'Vlastní 10', city: 'Praha', zip: '11000', country: 'CZ', ico: '12345678', dic: '', email: '', phone: '', notes: '' }
const profile = { ...client, bank_account: '123456/0100', iban: 'CZ6508000000192000145399', accent_color: '#16a34a', logo_url: logoUrl, business_registry: '', web: '', is_default: true }
delete profile.notes
const recurring = {
  name: 'Pravidelná faktura', recurrence: 'monthly', next_date: '2026-11-01', due_days: 14, is_active: true,
  sender_name: 'Dodavatel', sender_country: 'CZ', client_name: 'ABC', client_country: 'CZ', client_email: '',
  currency: 'CZK', vat_rate: 21, language: 'cs', notes: '',
  items: [{ description: 'Práce', quantity: 2, unit: 'hod', unit_price: 500, vat_rate: 21 }],
}

for (const [file, method, body] of [
  ['src/app/api/clients/route.ts', 'POST', client],
  ['src/app/api/clients/[id]/route.ts', 'PUT', client],
  ['src/app/api/sender-profiles/route.ts', 'POST', profile],
  ['src/app/api/sender-profiles/[id]/route.ts', 'PUT', profile],
  ['src/app/api/recurring/route.ts', 'POST', recurring],
  ['src/app/api/recurring/[id]/route.ts', 'PATCH', { is_active: false }],
]) {
  test(`${method} ${file} rejects forged ownership and still accepts the real form`, async () => {
    const { api, writes, filters } = apiFixture(file)
    for (const injected of [{ user_id: 'user_victim' }, { id: 'victim-record' }, { created_at: '2020-01-01' }, { unknown_column: true }]) {
      assert.equal((await api[method](request({ ...body, ...injected }), params)).status, 400)
    }
    assert.equal(writes.length, 0)
    const response = await api[method](request(body), params)
    assert(response.ok)
    assert.equal(writes.length, 1)
    if (method === 'POST') assert.equal(writes[0].row.user_id, 'user_owner')
    else {
      assert.equal(writes[0].row.user_id, undefined)
      assert(filters.some(([, field, value]) => field === 'user_id' && value === 'user_owner'))
      assert(filters.some(([, field, value]) => field === 'id' && value === 'own-record'))
    }
    const anonymous = apiFixture(file, { userId: null })
    assert.equal((await anonymous.api[method](request(body), params)).status, 401)
    assert.equal(anonymous.writes.length, 0)
  })
}

test('Account validation rejects malformed input before a service-role write', async () => {
  const { api, writes } = apiFixture('src/app/api/clients/[id]/route.ts')
  for (const body of [[], null, {}, { name: {} }, { name: '   ' }, { name: 'x'.repeat(301) }, { email: 'bad' }, { country: 'unknown' }]) {
    assert.equal((await api.PUT(request(body), params)).status, 400)
  }
  const broken = new Request('https://fakturo.online/api/clients/id', { method: 'PUT', body: '{broken' })
  assert.equal((await api.PUT(broken, params)).status, 400)
  assert.equal(writes.length, 0)
  assert(!('error' in accountInput.parseClientInput({ phone: '+420 123 456 789' }))) // Assistant edits remain partial.
  assert('error' in accountInput.parseRecurringInput({ next_date: '2026-02-30' }))
  assert('error' in accountInput.parseRecurringInput({ items: [{ ...recurring.items[0], invoice_id: 'victim' }] }))
  assert('error' in accountInput.parseRecurringInput({ due_days: -1 }))
})

test('Changing a recurring date resets its server anchor without accepting a supplied anchor', async () => {
  const { api, writes } = apiFixture('src/app/api/recurring/[id]/route.ts')
  assert.equal((await api.PATCH(request({ next_date: '2026-11-30', recurrence_anchor_date: '2026-01-31' }), params)).status, 400)
  assert.equal(writes.length, 0)
  assert.equal((await api.PATCH(request({ next_date: '2026-11-30' }), params)).status, 200)
  assert.equal(writes[0].row.recurrence_anchor_date, null)
  assert.equal(writes[0].row.next_date, '2026-11-30')
  assert.equal((await api.PATCH(request({ recurrence: 'monthly' }), params)).status, 200)
  assert.equal(writes[1].row.recurrence_anchor_date, null)
})

test('Only the configured public logos bucket can supply invoice images', () => {
  assert.equal(logos.isInvoiceLogoUrl(logoUrl), true)
  for (const value of [
    'https://attacker.test/logo.png', 'http://127.0.0.1/logo.png', 'file:///C:/private.png',
    `${storageOrigin}.attacker.test/storage/v1/object/public/logos/user_owner/123.png`,
    `${storageOrigin}/storage/v1/object/public/receipts/user_owner/123.png`,
    `${logoUrl}?redirect=https://attacker.test`, `${logoUrl}#fragment`,
    `${storageOrigin}/storage/v1/object/public/logos/user_owner/%2e%2e/private.png`,
    `${logoUrl}" onerror="window.audit=true`, `https://owner:password@fakturo-audit.supabase.co/storage/v1/object/public/logos/user_owner/123.png`,
  ]) assert.equal(logos.isInvoiceLogoUrl(value), false, value)
  assert.equal(logos.isPdfResourceAllowed(logoUrl, 'image'), true)
  assert.equal(logos.isPdfResourceAllowed(logoUrl, 'image', true), false)
  assert.equal(logos.isPdfResourceAllowed(logoUrl, 'script'), false)
  assert.equal(logos.isPdfResourceAllowed('https://attacker.test/image.png', 'image'), false)
  assert.equal(logos.isPdfResourceAllowed('data:image/png;base64,aGVsbG8=', 'image'), true)
  assert.equal(logos.isPdfResourceAllowed('data:font/ttf;base64,aGVsbG8=', 'font'), true)
  assert.equal(logos.isPdfResourceAllowed('data:text/html;base64,aGVsbG8=', 'document'), false)
})

test('Invoice input rejects unsafe logos and preserves uploaded logos and empty values', () => {
  const { parseInvoiceBody } = compile('src/lib/invoiceValidation.ts', { '@/lib/utils': utils, '@/lib/logoSources': logos })
  for (const sender_logo_url of [logoUrl, '', null, undefined]) assert('data' in parseInvoiceBody({ status: 'draft', sender_logo_url }))
  for (const sender_logo_url of ['https://attacker.test/logo.png', 'data:bad" onerror="window.audit=true', {}]) {
    assert.equal(parseInvoiceBody({ status: 'draft', sender_logo_url }).error, 'invalidData')
  }
})

const invoice = {
  invoice_type: 'faktura', invoice_number: 'AUDIT', sender_name: 'Dodavatel " onerror="window.audit=true', client_name: 'Klient',
  sender_country: 'CZ', currency: 'CZK', vat_payer: false, subtotal: 1, vat_amount: 0, total: 1,
  issue_date: '2026-10-21', due_date: '2026-10-21',
}
const ctx = {
  t: key => key, locale: 'cs', formatLocale: 'cs-CZ', sender: { code: 'CZ' },
  idLabels: () => ({ company: 'IČO', vat: 'DIČ' }), vatExemptNote: 'Neplátce DPH',
}
const { renderInvoiceHtml } = compile('src/lib/invoiceHtml.ts', { '@/lib/utils': utils, '@/lib/logoSources': logos })

test('PDF and email attributes escape quotes and legacy malicious logos are omitted', () => {
  assert.equal(utils.escapeHtml('"\'<>&'), '&quot;&#39;&lt;&gt;&amp;')
  const html = renderInvoiceHtml({ invoice: { ...invoice, sender_logo_url: logoUrl }, items: [], ctx })
  assert(html.includes(`src="${logoUrl}"`))
  assert(html.includes('Dodavatel &quot; onerror=&quot;window.audit=true'))
  const malicious = 'data:invalid" onerror="document.documentElement.dataset.audit=\'injected\''
  const oldHtml = renderInvoiceHtml({ invoice: { ...invoice, sender_logo_url: malicious }, items: [], ctx })
  assert(!oldHtml.includes('data:invalid'))
  const { renderBrandedEmail } = compile('src/lib/emailTemplate.ts', { '@/lib/utils': utils, '@/lib/logoSources': logos })
  const email = renderBrandedEmail({ senderName: invoice.sender_name, senderLogoUrl: logoUrl, bodyHtml: '' })
  assert(email.includes('&quot; onerror=&quot;'))
  assert(!renderBrandedEmail({ senderName: 'Dodavatel', senderLogoUrl: malicious, bodyHtml: '' }).includes(malicious))
})

test('PDF browser denies scripts and off-list requests, permits embedded fonts and QR', async () => {
  const events = [], requests = []
  let handler
  const page = {
    setJavaScriptEnabled: async enabled => events.push(['javascript', enabled]),
    setRequestInterception: async enabled => events.push(['interception', enabled]),
    on: (_event, fn) => { handler = fn }, setDefaultNavigationTimeout: () => {},
    setContent: async () => {
      assert.deepEqual(events.slice(0, 2), [['javascript', false], ['interception', true]])
      for (const [url, type, redirected] of [[logoUrl, 'image', false], ['http://127.0.0.1/private', 'image', false], [logoUrl, 'image', true], ['data:font/ttf;base64,aGVsbG8=', 'font', false]]) {
        handler({ url: () => url, resourceType: () => type, redirectChain: () => redirected ? [{}] : [],
          continue: async () => requests.push([url, 'allow']), abort: async () => requests.push([url, 'block']) })
      }
    },
    evaluateHandle: async () => {}, pdf: async () => Buffer.from('%PDF'),
  }
  let closed = false
  const { renderPdfFromHtml } = compile('src/lib/pdfBrowser.ts', {
    '@/lib/logoSources': logos, 'puppeteer-core': { launch: async () => ({ newPage: async () => page, close: async () => { closed = true } }) },
  })
  assert.equal((await renderPdfFromHtml('<html></html>')).toString(), '%PDF')
  assert.deepEqual(requests.map(row => row[1]), ['allow', 'block', 'block', 'allow'])
  assert.equal(closed, true)
})

const chrome = process.env.CHROME_EXECUTABLE_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
test('Real Chrome renders PDF with embedded font/QR while injected script and local request are blocked', { skip: !fs.existsSync(chrome), timeout: 30_000 }, async () => {
  const puppeteer = require('puppeteer-core')
  const snapshot = { marker: null, qrLoaded: false, blocked: false, failures: [] }
  const { renderPdfFromHtml } = compile('src/lib/pdfBrowser.ts', {
    '@/lib/logoSources': logos,
    'puppeteer-core': { launch: async options => {
      const browser = await puppeteer.launch({ ...options, executablePath: chrome })
      const newPage = browser.newPage.bind(browser)
      browser.newPage = async () => {
        const page = await newPage()
        page.on('requestfailed', req => {
          if (req.url().startsWith('http://127.0.0.1:49159/')) {
            snapshot.failures.push(req.failure()?.errorText)
            snapshot.blocked = req.failure()?.errorText.startsWith('net::ERR_BLOCKED_BY_CLIENT') ?? false
          }
        })
        const pdf = page.pdf.bind(page)
        page.pdf = async options => {
          const value = await page.evaluate(() => ({ marker: document.documentElement.dataset.audit ?? null, qrLoaded: document.querySelector('.summary-qr img')?.naturalWidth > 0, fontLoaded: document.fonts.check('12px "Noto Sans"') }))
          Object.assign(snapshot, value)
          return pdf(options)
        }
        return page
      }
      return browser
    } },
  })
  const qr = await require('qrcode').toDataURL('SPD*1.0*ACC:CZ6508000000192000145399*AM:1.00*CC:CZK', { width: 150, margin: 1 })
  const html = renderInvoiceHtml({ invoice: { ...invoice, sender_logo_url: 'data:bad" onerror="document.documentElement.dataset.audit=\'injected\'' }, items: [], ctx, qrCode: qr })
    .replace('</body>', '<script>document.documentElement.dataset.audit="injected"</script><img src="http://127.0.0.1:49159/audit"></body>')
  const pdf = await renderPdfFromHtml(html)
  assert.equal(Buffer.from(pdf).subarray(0, 4).toString(), '%PDF')
  assert.equal(snapshot.marker, null)
  assert.equal(snapshot.blocked, true, JSON.stringify(snapshot))
  assert.equal(snapshot.qrLoaded, true)
  assert.equal(snapshot.fontLoaded, true)
})
