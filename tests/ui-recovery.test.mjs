import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import { createRequire, registerHooks } from 'node:module'

const require = createRequire(import.meta.url)
const { NextRequest, NextResponse } = require('next/server')
const { unstable_doesMiddlewareMatch: matchesMiddleware } = require('next/experimental/testing/server')
// Next normally resolves this extensionless ESM import inside its own loader.
const intlResolution = registerHooks({ resolve(specifier, context, next) { return next(specifier === 'next/server' ? 'next/server.js' : specifier, context) } })
const createIntlMiddleware = require('next-intl/middleware').default
intlResolution.deregister()

// Exercise the actual component handlers with transport/state substitutes. These
// regressions need no customer account, browser session or production mutation.
function handler(file, name, globals = {}) {
  const source = fs.readFileSync(file, 'utf8')
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.ESNext, true, ts.ScriptKind.TSX)
  let declaration
  const visit = node => {
    if (ts.isFunctionDeclaration(node) && node.name?.text === name) declaration = node
    if (!declaration) ts.forEachChild(node, visit)
  }
  visit(tree)
  assert.ok(declaration, `${name} exists in ${file}`)
  const js = ts.transpileModule(`${declaration.getText(tree)}\nglobalThis.run = ${name}`, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText
  const context = vm.createContext({ exports: {}, URL, URLSearchParams, Event, ...globals })
  vm.runInContext(js, context, { filename: file })
  return context.run
}

function compile(file, mocks = {}) {
  const exports = {}
  const source = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText
  vm.runInNewContext(source, { exports, URLSearchParams, Response, require: name => {
    if (name in mocks) return mocks[name]
    throw new Error(`Unexpected dependency: ${name}`)
  } })
  return exports
}

test('Bank matching never confirms a failed, empty or invalid update and recovers from offline', async () => {
  const responses = [
    async () => ({ ok: false, json: async () => ({ updated: 2 }) }),
    ...[0, -1, 3, 1.5, '2', null].map(updated => async () => ({ ok: true, json: async () => ({ updated }) })),
    async () => ({ ok: true, json: async () => { throw new Error('Malformed JSON') } }),
    async () => { throw new Error('Offline') },
  ]
  for (const fetch of responses) {
    let confirmed = null, busy = false, error = ''
    const run = handler('src/components/BankStatementUpload.tsx', 'confirm', {
      result: { matches: [{ invoiceId: 'one' }, { invoiceId: 'two' }] }, confirming: false, fetch,
      setConfirming: value => { busy = value }, setConfirmed: value => { confirmed = value }, setError: value => { error = value },
      t: key => key, tc: key => key,
    })
    await run()
    assert.equal(confirmed, null)
    assert.equal(busy, false)
    assert.ok(error)
  }
})

test('Bank matching displays the server-confirmed count, including partial success', async () => {
  for (const updated of [1, 2]) {
    let confirmed = null
    const run = handler('src/components/BankStatementUpload.tsx', 'confirm', {
      result: { matches: [{ invoiceId: 'one' }, { invoiceId: 'two' }] }, confirming: false,
      fetch: async () => ({ ok: true, json: async () => ({ updated }) }),
      setConfirming: () => {}, setError: () => {}, setConfirmed: value => { confirmed = value }, t: key => key, tc: key => key,
    })
    await run()
    assert.equal(confirmed, updated)
  }
})

test('Bank confirmation API rejects invalid input, surfaces DB failure and counts only current-user updates', async () => {
  const invoiceId = '11111111-1111-4111-8111-111111111111'
  let userId = 'verified-user', outcome = { data: [{ id: invoiceId }], error: null }, logged = [], filters = [], calls = 0
  const query = {
    update() { return this }, in(name, ids) { filters.push([name, ...ids]); return this },
    eq(name, value) { filters.push([name, value]); return this }, select: async () => outcome,
  }
  const { POST } = compile('src/app/api/bank/confirm/route.ts', {
    '@clerk/nextjs/server': { auth: async () => ({ userId }) },
    'next/server': { NextResponse: { json: (value, init) => Response.json(value, init) } },
    '@/lib/supabase': { createServiceClient: () => { calls++; return { from: () => query } } },
    '@/lib/apiLocale': { apiT: async () => key => key },
    '@/lib/invoiceLifecycle': { logInvoiceEvent: async (_db, id, owner) => { logged.push([id, owner]) } },
  })
  const req = value => new Request('https://fakturo.test/api/bank/confirm', { method: 'POST', body: typeof value === 'string' ? value : JSON.stringify(value) })
  userId = null
  assert.equal((await POST(req({ invoiceIds: [invoiceId] }))).status, 401)
  userId = 'verified-user'
  for (const invalid of ['{bad', {}, { invoiceIds: 'one' }, { invoiceIds: [] }, { invoiceIds: [1] }, { invoiceIds: ['bad-id'] }]) assert.equal((await POST(req(invalid))).status, 400)
  assert.equal(calls, 0)
  outcome = { data: null, error: { message: 'Sensitive DB detail' } }
  const failed = await POST(req({ invoiceIds: [invoiceId] }))
  assert.equal(failed.status, 500)
  assert.equal((await failed.json()).error, 'saveFailed')
  assert.equal(logged.length, 0)
  outcome = { data: [{ id: invoiceId }], error: null }
  filters = []
  assert.equal((await (await POST(req({ invoiceIds: [invoiceId] }))).json()).updated, 1)
  assert.ok(filters.some(([name, value]) => name === 'user_id' && value === 'verified-user'))
  assert.ok(filters.some(([name, value]) => name === 'status' && value === 'sent'))
  assert.deepEqual(logged, [[invoiceId, 'verified-user']])
  outcome = { data: [], error: null }
  assert.equal((await (await POST(req({ invoiceIds: [invoiceId] }))).json()).updated, 0)
})

test('Recurring pause preserves active state on server or network failure', async () => {
  for (const fetch of [async () => ({ ok: false, json: async () => ({ error: 'Failure' }) }), async () => { throw new Error('Offline') }]) {
    let items = [{ id: 'one', is_active: true }], error = '', pending = null
    const run = handler('src/components/RecurringPageClient.tsx', 'toggleActive', {
      pendingId: null, fetch, tc: key => key, showError: value => { error = value },
      setPendingId: value => { pending = value }, setItems: update => { items = update(items) },
    })
    await run('one', true)
    assert.equal(items[0].is_active, true)
    assert.ok(error)
    assert.equal(pending, null)
  }
})

test('Recurring pause uses the confirmed server state and rejects unrelated responses', async () => {
  for (const record of [{ id: 'one', is_active: false }, { id: 'other', is_active: false }]) {
    let items = [{ id: 'one', is_active: true }]
    const run = handler('src/components/RecurringPageClient.tsx', 'toggleActive', {
      pendingId: null, fetch: async () => ({ ok: true, json: async () => record }),
      tc: key => key, showError: () => {}, setPendingId: () => {}, setItems: update => { items = update(items) },
    })
    await run('one', true)
    assert.equal(items[0].is_active, record.id !== 'one')
  }
})

const deletes = [
  ['src/components/ClientsManager.tsx', 'remove', 'setClients'],
  ['src/components/RecurringPageClient.tsx', 'deleteRecurring', 'setItems'],
  ['src/components/ItemTemplatesManager.tsx', 'remove', 'setTemplates'],
  ['src/components/ItemTemplatesPicker.tsx', 'deleteTemplate', 'setTemplates'],
]
for (const [file, name, setter] of deletes) {
  test(`${file}: failed deletion keeps the record and permits retry`, async () => {
    for (const outcome of ['server-error', 'offline', 'success']) {
      let items = [{ id: 'one' }], error = '', busy = null
      const run = handler(file, name, {
        deleting: false, pendingId: null, deletingId: null, confirm: () => true, tc: key => key, t: key => key,
        fetch: async () => { if (outcome === 'offline') throw new Error('Offline'); return { ok: outcome === 'success' } },
        [setter]: update => { items = update(items) }, setDeleteId: () => {},
        setDeleting: value => { busy = value }, setPendingId: value => { busy = value }, setDeletingId: value => { busy = value },
        showError: value => { error = value },
      })
      await run('one')
      assert.equal(items.length, outcome === 'success' ? 0 : 1)
      assert.equal(Boolean(error), outcome !== 'success')
      assert.ok(busy === false || busy === null)
    }
  })
}

test('Supplier profile deletion reports failures without removing the profile', async () => {
  for (const ok of [false, true]) {
    let deleted = false, busy = true, error = ''
    const run = handler('src/components/SenderProfilesManager.tsx', 'remove', {
      profile: { id: 'one' }, deleting: false, confirm: () => true, t: key => key, tc: key => key,
      fetch: async () => ({ ok }), onDelete: () => { deleted = true }, setDeleting: value => { busy = value }, showError: value => { error = value },
    })
    await run()
    assert.equal(deleted, ok)
    assert.equal(Boolean(error), !ok)
    assert.equal(busy, false)
  }
})

test('Manual import restores an editable retry state after a network error', async () => {
  let state = 'idle', error = ''
  const run = handler('src/components/import/ManualImportRequest.tsx', 'send', {
    state, files: [], source: '', note: '', FormData: class { append() {} },
    fetch: async () => { throw new Error('Offline') },
    setState: value => { state = value }, setError: value => { error = value }, t: key => key,
  })
  await run()
  assert.equal(state, 'idle')
  assert.equal(error, 'requestFailed')
})

const countries = compile('src/lib/countries.ts')
const { isCsOnlyPath } = compile('src/lib/seo/cs-only-paths.ts')
function countryHook({ chosen = 'CZ', locale = 'en', account = null, fetch = async () => { throw new Error('Must not write an account') }, pathname = '/sign-up', search = '?returnTo=%2Finvoices%2Fnew%3FgeneratorTransfer%3Dfixture', hash = '#details' } = {}) {
  let index = 0, replaced = null, events = 0, refreshes = 0, pathnameRequest = null
  const cookies = []
  const document = { get cookie() { return cookies.join('; ') }, set cookie(value) { cookies.push(value) } }
  const router = { replace: () => { throw new Error('Soft locale navigation can drop fragments in the default-locale RSC redirect') }, refresh: () => { refreshes++ } }
  const run = handler('src/components/i18n/useCountry.ts', 'useCountry', {
    ...countries, useLocale: () => locale, useRouter: () => router, usePathname: () => pathname,
    getPathname: args => { pathnameRequest = args; return `${args.locale === 'cs' ? '' : `/${args.locale}`}${args.href}` },
    useState: () => [index++ === 0 ? chosen : true, () => {}], useEffect: () => {}, useCallback: callback => callback,
    useAccountCountry: () => account, document, window: { location: { search, hash, replace: href => { replaced = href } }, dispatchEvent: () => { events++ } },
    fetch, COUNTRY_CHOSEN_EVENT: 'country-chosen',
    languageSwitchHref: handler('src/lib/seo/landing-routes.ts', 'languageSwitchHref', {
      LANDING_SLUGS: ['faktura-online-zdarma'], LANDING_LOCALES: ['cs', 'en'], isCsOnlyPath,
    }),
  })
  return { hook: run(), replaced: () => replaced, pathnameRequest: () => pathnameRequest, refreshes: () => refreshes, cookie: () => document.cookie, events: () => events }
}

test('Explicit business country is independent of the interface language', () => {
  const { hook } = countryHook()
  assert.equal(hook.country, 'CZ')
  assert.equal(countries.COUNTRIES[hook.country].currency, 'CZK')
  assert.equal(countries.COUNTRIES[hook.country].vatRates[0], 21)
  assert.equal(countryHook({ account: countries.COUNTRIES.GB }).hook.country, 'GB')
})

test('Changing public language preserves the authentication query and hash without changing account data', async () => {
  const result = countryHook({ locale: 'cs' })
  await result.hook.apply('CZ', 'en')
  assert.equal(result.replaced(), '/en/sign-up?returnTo=%2Finvoices%2Fnew%3FgeneratorTransfer%3Dfixture#details')
  assert.equal(result.pathnameRequest().locale, 'en')
  assert.equal(result.pathnameRequest().href, '/sign-up?returnTo=%2Finvoices%2Fnew%3FgeneratorTransfer%3Dfixture#details')
  assert.match(result.cookie(), /^fakturo_country=CZ;/)
  assert.match(result.cookie(), /fakturo_locale=en;/)
})

test('Returning an account to Czech uses canonical full navigation and preserves the settings fragment', async () => {
  let saved
  const result = countryHook({ locale: 'en', account: countries.COUNTRIES.CZ, pathname: '/settings', search: '?qa=country-language', hash: '#zeme',
    fetch: async (url, options) => { saved = { url, body: JSON.parse(options.body) }; return { ok: true } } })
  await result.hook.apply('CZ', 'cs')
  assert.equal(saved.url, '/api/settings/country')
  assert.deepEqual(saved.body, { country: 'CZ', locale: 'cs' })
  assert.equal(result.pathnameRequest().locale, 'cs')
  assert.equal(result.pathnameRequest().href, '/settings?qa=country-language#zeme')
  assert.equal(result.replaced(), '/settings?qa=country-language#zeme')
  assert.equal(result.refreshes(), 0)
})

test('Saving the current locale refreshes after persistence without changing the URL', async () => {
  const result = countryHook({ locale: 'cs', account: countries.COUNTRIES.CZ, fetch: async () => ({ ok: true }) })
  await result.hook.apply('CZ', 'cs')
  assert.equal(result.replaced(), null)
  assert.equal(result.pathnameRequest(), null)
  assert.equal(result.refreshes(), 1)
})

test('Failed account-country save leaves cookie and navigation unchanged', async () => {
  const result = countryHook({ account: countries.COUNTRIES.CZ, fetch: async () => ({ ok: false }) })
  await assert.rejects(result.hook.apply('US', 'en'), /COUNTRY_SAVE_FAILED/)
  assert.equal(result.cookie(), '')
  assert.equal(result.replaced(), null)
  assert.equal(result.pathnameRequest(), null)
  assert.equal(result.events(), 0)
})

test('Explicit Czech language is not redirected to the business country default', () => {
  const localeOf = handler('src/middleware.ts', 'localeOf', countries)
  const localize = handler('src/middleware.ts', 'localize', {
    ...countries, localeOf, isUnknownBlogPost: () => false, consolidationDestination: () => null, isCsOnlyPath, LANDING_SLUGS: [], LANDING_LOCALES: ['cs', 'en'],
    NextResponse: { redirect: url => ({ redirected: url.pathname }) },
    intl: () => ({ localized: true, cookies: { set: () => {} } }),
    preserveEncodedClientPath: () => {},
  })
  const values = { fakturo_country: 'US', fakturo_locale: 'cs' }
  const nextUrl = new URL('https://fakturo.test/faktura-online-zdarma')
  nextUrl.clone = () => new URL(nextUrl)
  const request = { nextUrl, cookies: { get: key => ({ value: values[key] }) }, headers: { get: () => null } }
  assert.equal(localize(request).localized, true)
  delete values.fakturo_locale
  assert.equal(localize(request).redirected, '/en/faktura-online-zdarma')
})

test('Client names containing percent survive the installed locale middleware without a second decode', () => {
  const localeOf = handler('src/middleware.ts', 'localeOf', countries)
  const preserveEncodedClientPath = handler('src/middleware.ts', 'preserveEncodedClientPath', { localeOf })
  const intl = createIntlMiddleware({ locales: countries.LOCALES, defaultLocale: 'cs', localePrefix: 'as-needed', localeDetection: false, localeCookie: false, alternateLinks: false })
  const localize = handler('src/middleware.ts', 'localize', { ...countries, localeOf, isUnknownBlogPost: () => false, consolidationDestination: () => null, preserveEncodedClientPath, intl, isCsOnlyPath, LANDING_SLUGS: [], LANDING_LOCALES: ['cs', 'en'], NextResponse })
  for (const name of ['fixture 100% customer', '100%2F literal', 'Žluťoučký 25% zákazník', '100% / partner', '100% ? # & + partner']) {
    const segment = encodeURIComponent(name)
    for (const prefix of ['', '/en', '/de', '/cs']) {
      const request = new NextRequest(`https://fakturo.test${prefix}/clients/${segment}?source=fixture%20%C4%8D&returnTo=%2Finvoices%2Fnew`)
      const response = localize(request)
      const target = new URL(response.headers.get('x-middleware-rewrite') ?? response.headers.get('location'))
      assert.equal(target.origin, request.nextUrl.origin)
      assert.equal(target.pathname, `${prefix === '/cs' ? '' : prefix || '/cs'}/clients/${segment}`)
      assert.equal(decodeURIComponent(target.pathname.split('/clients/')[1]), name)
      assert.equal(target.searchParams.get('source'), 'fixture č')
      assert.equal(target.searchParams.get('returnTo'), '/invoices/new')
    }
  }
})

test('Encoded client repair leaves other routes and external destinations untouched', () => {
  const localeOf = handler('src/middleware.ts', 'localeOf', countries)
  const preserve = handler('src/middleware.ts', 'preserveEncodedClientPath', { localeOf })
  const request = new NextRequest('https://fakturo.test/clients/100%25')
  for (const [bare, target] of [
    ['/invoices/100%25', 'https://fakturo.test/cs/invoices/100%25'],
    ['/clients/ordinary', 'https://fakturo.test/cs/clients/ordinary'],
    ['/clients/100%25/child', 'https://fakturo.test/cs/clients/100%25/child'],
    ['/clients//100%25', 'https://fakturo.test/cs/clients//100%25'],
    ['/api/clients/100%25', 'https://fakturo.test/cs/api/clients/100%25'],
    ['/clients/100%', 'https://fakturo.test/cs/clients/100%'],
    ['/clients/100%25%broken', 'https://fakturo.test/cs/clients/100%25%broken'],
    ['/clients/100%25', 'https://external.test/cs/clients/100%25'],
    ['/clients/100%25', 'https://fakturo.test/unsupported/clients/100%25'],
    ['/clients/100%25', 'https://fakturo.test/cs/other/100%25'],
  ]) {
    const response = NextResponse.rewrite(target)
    const original = response.headers.get('x-middleware-rewrite')
    preserve(request, response, bare)
    assert.equal(response.headers.get('x-middleware-rewrite'), original)
  }
  const redirect = NextResponse.redirect('https://external.test/clients/100%25')
  preserve(request, redirect, '/clients/100%25')
  assert.equal(redirect.headers.get('location'), 'https://external.test/clients/100%25')
  assert.equal(redirect.headers.get('x-middleware-rewrite'), null)
})

test('Client names ending in a file-like suffix still receive locale and account middleware', () => {
  const file = 'src/middleware.ts'
  const tree = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.ESNext, true)
  const declaration = tree.statements.filter(ts.isVariableStatement).flatMap(statement => [...statement.declarationList.declarations]).find(node => node.name.getText(tree) === 'config')
  const config = vm.runInNewContext(`(${declaration.initializer.getText(tree)})`)
  for (const locale of ['', ...countries.LOCALES.map(value => `/${value}`)]) {
    for (const name of ['firm.example', 'Example s.r.o', '100% firm.example']) {
      assert.equal(matchesMiddleware({ config, nextConfig: {}, url: `https://fakturo.test${locale}/clients/${encodeURIComponent(name)}` }), true)
    }
  }
  for (const path of ['/logo.png', '/screenshots/dashboard.webp', '/_next/static/chunk.js', '/_vercel/insights/script.js']) {
    assert.equal(matchesMiddleware({ config, nextConfig: {}, url: `https://fakturo.test${path}` }), false)
  }
})

test('Client detail decodes the actual Next route segment exactly once and tolerates a literal percent', () => {
  const decode = handler('src/app/[locale]/(dashboard)/clients/[name]/page.tsx', 'decodeClientRouteName')
  for (const name of ['fixture 100% customer', '100%2F literal', 'Žluťoučký 25% zákazník', '100% / partner', 'firm.example', '100% ? # & + partner']) {
    assert.equal(decode(encodeURIComponent(name)), name)
  }
  assert.equal(decode('100% customer'), '100% customer')
  assert.equal(decode('malformed%escape'), 'malformed%escape')
})

test('A new account preserves the independently chosen business country and language', async () => {
  const values = { fakturo_country: 'CZ', fakturo_locale: 'en' }
  const { regionForNewUser } = compile('src/lib/ensureUser.ts', {
    'next/headers': { cookies: async () => ({ get: key => ({ value: values[key] }) }) },
    '@clerk/nextjs/server': {}, '@/lib/supabase': {}, '@/lib/countries': countries,
  })
  assert.equal((await regionForNewUser()).country, 'CZ')
  assert.equal((await regionForNewUser()).locale, 'en')
  delete values.fakturo_locale
  assert.equal((await regionForNewUser()).locale, 'cs')
})

test('Consent waits for country selection even when navigating from an open marketing banner', () => {
  let open = false, country = null, consent = null
  function visit(pathname) {
    handler('src/components/consent/SiteAnalytics.tsx', 'offerWhenReady', {
      GA_ID: 'G-EXAMPLE', pathname, COUNTRY_COOKIE: 'fakturo_country',
      readConsent: () => consent, readCookie: () => country,
      setOpen: value => { open = value },
    })()
  }
  visit('/')
  assert.equal(open, true)
  visit('/faktura-online-zdarma')
  assert.equal(open, false)
  country = 'CZ'
  visit('/faktura-online-zdarma')
  assert.equal(open, true)
  consent = 'denied'
  visit('/faktura-online-zdarma')
  assert.equal(open, false)
  visit('/cenik')
  assert.equal(open, false)
  consent = 'granted'
  visit('/')
  assert.equal(open, false)
})

test('The root country chooser stays off saved-account and shared-document routes', () => {
  const skip = handler('src/components/i18n/CountryChooser.tsx', 'skipCountryChooser')
  for (const path of ['/dashboard', '/settings', '/invoices/new', '/clients/any', '/checkout', '/desktop/connect', '/f/token', '/ucetni/token']) assert.equal(skip(path), true, path)
  for (const path of ['/', '/sign-in', '/sign-up', '/cenik', '/kontakt', '/blog/jak-vystavit-fakturu', '/faktura-online-zdarma/unknown', '/generator']) assert.equal(skip(path), true, path)
  assert.equal(skip('/faktura-online-zdarma'), false)
})

test('Checkout intent survives custom authentication through a narrow normalized return allowlist', () => {
  const { safeAuthReturnTo, authReturnHref } = compile('src/lib/auth/return-to.ts')
  for (const locale of ['', 'cs/', 'en/', 'de/', 'fr/', 'es/', 'it/', 'pl/', 'nl/', 'pt/', 'sk/']) {
    for (const plan of ['start', 'pro']) for (const billing of ['monthly', 'annual']) {
      const target = `/checkout?plan=${plan}&billing=${billing}`
      assert.equal(safeAuthReturnTo(`/${locale}checkout?billing=${billing}&plan=${plan}`), target)
      assert.equal(authReturnHref('/sign-in', target), `/sign-in?returnTo=${encodeURIComponent(target)}`)
      assert.equal(authReturnHref('/sign-up', target), `/sign-up?returnTo=${encodeURIComponent(target)}`)
      assert.equal(authReturnHref('/sign-in/sso-callback', target), `/sign-in/sso-callback?returnTo=${encodeURIComponent(target)}`)
    }
  }
  for (const value of [
    'https://attacker.test/checkout?plan=pro&billing=annual', '//attacker.test/checkout?plan=pro&billing=annual',
    '/checkout?plan=pro&billing=annual&redirect=https://attacker.test', '/checkout?plan=pro&plan=start&billing=annual',
    '/checkout?plan=pro&billing=annual&billing=monthly', '/checkout?plan=owner&billing=annual', '/checkout?plan=pro&billing=free',
    '/checkout?plan=pro', '/checkout?plan=pro&billing=annual#external', '/checkout?plan=pro&billing=annual%0a',
  ]) assert.equal(safeAuthReturnTo(value), '/dashboard', value)
})

test('Partial and zero bank-update messages exist in every supported language', () => {
  for (const locale of countries.LOCALES) {
    const messages = JSON.parse(fs.readFileSync(`src/i18n/messages/${locale}.json`, 'utf8'))
    assert.ok(messages.bankUpload.noneUpdated)
    assert.match(messages.bankUpload.notUpdated, /\{count\}/)
  }
})

test('Corrective invoice creation uses the atomic original-lock RPC and retains the original ID only as a reference', async () => {
  let invocation
  const original = { id: 'original', public_token: 'private-token', user_id: 'verified-user', invoice_number: '20260001', created_at: 'old', invoice_items: [], sender_name: 'Supplier', client_name: 'Client', vat_payer: true }
  const run = handler('src/lib/invoiceLifecycle.ts', 'insertDerivedInvoice', {
    NOT_COPIED: ['id', 'invoice_items', 'created_at', 'updated_at', 'status', 'public_token', 'invoice_number', 'variable_symbol', 'related_invoice_id', 'related_invoice_number', 'correction_reason', 'exchange_rate'],
    calcTotals: () => ({ subtotal: -100, vat_amount: -21, total: -121 }), nextInvoiceNumber: async () => '20260002',
    saveInvoiceAtomic: () => { throw new Error('Correction must lock and cancel its original in the same RPC') },
  })
  const result = await run({ rpc: async (name, params) => { invocation = { name, params }; return { data: { id: 'correction', invoice_number: '20260002' }, error: null } } },
    'verified-user', original, { status: 'cancelled', invoice_type: 'opravny' },
    [{ description: 'Service', quantity: -1, unit: 'hour', unit_price: 100, vat_rate: 21 }], { originalId: 'original', cancelOriginal: true })
  assert.equal(result.id, 'correction')
  assert.equal(invocation.name, 'create_invoice_correction_atomic')
  assert.equal(invocation.params.p_user_id, 'verified-user')
  assert.equal(invocation.params.p_original_id, 'original')
  assert.equal(invocation.params.p_cancel_original, true)
  assert.equal(invocation.params.p_header.public_token, undefined)
  assert.equal(invocation.params.p_header.id, undefined)
  assert.equal(invocation.params.p_items[0].quantity, -1)
  assert.equal(invocation.params.p_items[0].position, 0)
})

test('Storno route relies on one transaction and reports a concurrent cancellation as conflict', async () => {
  let code = null, calls = 0
  const query = { select() { return this }, eq() { return this }, single: async () => ({ data: { id: 'original', invoice_number: '20260001', invoice_type: 'faktura', status: 'sent', invoice_items: [] } }) }
  const { POST } = compile('src/app/api/invoices/[id]/correction/route.ts', {
    '@clerk/nextjs/server': { auth: async () => ({ userId: 'verified-user' }) },
    'next/server': { NextResponse: { json: (value, init) => Response.json(value, init) } },
    '@/lib/apiLocale': { apiT: async () => key => key },
    '@/lib/supabase': { createServiceClient: () => ({ from: () => query }) },
    '@/lib/invoiceLifecycle': {
      isLocked: () => true, logInvoiceEvent: async () => {},
      insertDerivedInvoice: async (_db, userId, _original, _header, _items, correction) => {
        calls++
        assert.equal(userId, 'verified-user')
        assert.equal(correction.originalId, 'original')
        assert.equal(correction.cancelOriginal, true)
        return code ? { error: 'Internal database details', code } : { id: 'correction', invoice_number: '20260002' }
      },
    },
  })
  const request = () => new Request('https://fakturo.test/api/invoices/original/correction', { method: 'POST', body: JSON.stringify({ kind: 'storno' }) })
  assert.equal((await POST(request(), { params: { id: 'original' } })).status, 201)
  code = '55000'
  const conflict = await POST(request(), { params: { id: 'original' } })
  assert.equal(conflict.status, 409)
  assert.equal((await conflict.json()).error, 'correctionNotAllowed')
  assert.equal(calls, 2)
})
