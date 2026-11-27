// Soukromí stránky Zprávy: každý přihlášený vidí jen svoje zprávy s Fakturem,
// přehled všech zpráv je zrušený a nástroje správy jsou jen v Nastavení pro admina.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { createRequire, registerHooks } from 'node:module'
import ts from 'typescript'

const require = createRequire(import.meta.url)
const { NextRequest, NextResponse } = require('next/server')
const resolution = registerHooks({ resolve(specifier, context, next) { return next(specifier === 'next/server' ? 'next/server.js' : specifier, context) } })
const createIntlMiddleware = require('next-intl/middleware').default
resolution.deregister()

const jsxRuntime = {
  Fragment: Symbol.for('fragment'),
  jsx: (type, props) => ({ type, props }),
  jsxs: (type, props) => ({ type, props }),
}

function load(file, mocks = {}, globals = {}) {
  const filename = path.resolve(file)
  const module = { exports: {} }
  const source = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true, jsx: ts.JsxEmit.ReactJSX },
  }).outputText
  vm.runInNewContext(source, {
    module, exports: module.exports, URL, URLSearchParams, console, Date, Promise, Set, Map, JSON, process: { env: { NODE_ENV: 'test' } },
    require: name => {
      if (Object.hasOwn(mocks, name)) return mocks[name]
      if (name === 'react/jsx-runtime') return jsxRuntime
      if (name.startsWith('@/')) return load(`src/${name.slice(2)}.ts`, mocks)
      if (name.startsWith('.')) return load(`${path.resolve(path.dirname(filename), name)}.ts`, mocks)
      return require(name)
    }, ...globals,
  }, { filename })
  return module.exports
}

// Komponenty v testu nevykreslujeme — stačí vědět, která komponenta je ve stromu.
const componentStub = () => new Proxy({}, { get: (_, name) => name === '__esModule' ? true : Object.assign(() => null, { displayName: String(name) }) })

function walk(node, visit) {
  if (node == null || typeof node === 'boolean') return
  if (Array.isArray(node)) return node.forEach(child => walk(child, visit))
  if (typeof node !== 'object') return visit(node)
  visit(node)
  walk(node.props?.children, visit)
}
const textOf = tree => { const out = []; walk(tree, n => { if (typeof n === 'string' || typeof n === 'number') out.push(String(n)) }); return out.join(' ') }
const componentsIn = tree => { const out = new Set(); walk(tree, n => { if (typeof n?.type === 'function' && n.type.displayName) out.add(n.type.displayName) }); return out }

// ---------- falešná databáze s opravdovými filtry (vč. ILIKE s escapováním) ----------
function likeToRegExp(pattern) {
  let re = ''
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i]
    if (ch === '\\' && i + 1 < pattern.length) { re += pattern[++i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); continue }
    re += ch === '%' ? '.*' : ch === '_' ? '.' : ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  }
  return new RegExp(`^${re}$`, 'i')
}

function fakeDb(rows, { ignoreFilters = false, users = {} } = {}) {
  const calls = []
  return {
    calls,
    from(table) {
      const filters = []
      let limit = Infinity
      let single = false
      const result = () => {
        if (table === 'users') {
          const id = filters.find(f => f[0] === 'eq' && f[1] === 'id')?.[2]
          return { data: users[id] ?? null, error: null }
        }
        assert.equal(table, 'inbox_messages')
        calls.push(filters)
        const data = (ignoreFilters ? rows : rows.filter(row => filters.every(([op, col, val]) =>
          op === 'eq' ? row[col] === val : op === 'is' ? row[col] === val : op === 'ilike' ? likeToRegExp(val).test(row[col] ?? '') : true)))
          .slice().sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, limit)
        return { data: single ? data[0] ?? null : data, error: null }
      }
      const query = {
        select() { return query },
        eq(col, val) { filters.push(['eq', col, val]); return query },
        is(col, val) { filters.push(['is', col, val]); return query },
        ilike(col, val) { filters.push(['ilike', col, val]); return query },
        order() { return query },
        limit(n) { limit = n; return query },
        single() { single = true; return query },
        maybeSingle() { single = true; return query },
        then(resolve, reject) { return Promise.resolve(result()).then(resolve, reject) },
      }
      return query
    },
  }
}

const ME = 'user_me'
const ADMIN = 'user_admin'
const rows = [
  { id: 'm1', source: 'support', category: 'support', email: 'me@firma.cz', user_id: ME, subject: 'Moje podpora', message: 'moje-1', created_at: '2026-11-01T10:00:00Z' },
  { id: 'm2', source: 'support', category: 'import', email: 'me@firma.cz', user_id: ME, subject: 'Převod dat z Fakturoid', message: 'moje-import', created_at: '2026-11-03T10:00:00Z' },
  { id: 'm3', source: 'contact', category: 'dotaz', email: 'ME@Firma.cz', user_id: null, subject: 'Dotaz k produktu', message: 'moje-kontakt', created_at: '2026-11-02T10:00:00Z' },
  { id: 'f1', source: 'support', category: 'support', email: 'cizi@jinde.cz', user_id: 'user_other', subject: 'Cizí podpora', message: 'CIZI-1', created_at: '2026-11-04T10:00:00Z' },
  { id: 'f2', source: 'contact', category: 'dotaz', email: 'cizi@jinde.cz', user_id: null, subject: 'Cizí kontakt', message: 'CIZI-2', created_at: '2026-11-05T10:00:00Z' },
  // stejný e-mail, ale zprávu poslal jiný účet — patří jemu
  { id: 'f3', source: 'support', category: 'support', email: 'me@firma.cz', user_id: 'user_other', subject: 'Cizí účet se stejným e-mailem', message: 'CIZI-3', created_at: '2026-11-06T10:00:00Z' },
  // podpora po smazaném účtu (user_id = null) se podle e-mailu nepřiřazuje
  { id: 'f4', source: 'support', category: 'support', email: 'me@firma.cz', user_id: null, subject: 'Podpora smazaného účtu', message: 'CIZI-4', created_at: '2026-11-07T10:00:00Z' },
  // zástupné znaky v e-mailu účtu nesmí pustit cizí adresy
  { id: 'f5', source: 'contact', category: 'dotaz', email: 'axb@test.cz', user_id: null, subject: 'Wildcard', message: 'CIZI-5', created_at: '2026-11-08T10:00:00Z' },
  { id: 'a1', source: 'support', category: 'idea', email: 'vaclav.urbanec2@gmail.com', user_id: ADMIN, subject: 'Adminova zpráva', message: 'admin-1', created_at: '2026-11-01T09:00:00Z' },
]
const users = {
  [ME]: { email: 'me@firma.cz' },
  [ADMIN]: { email: 'vaclav.urbanec2@gmail.com' },
  user_wild: { email: 'a_b@test.cz' },
}

const inbox = load('src/lib/inbox/own-messages.ts')
const plain = value => JSON.parse(JSON.stringify(value))
const ids = list => plain(list.map(m => m.id))

test('loadOwnMessages returns only the signed-in user\'s rows, newest first', async () => {
  const db = fakeDb(rows)
  const own = await inbox.loadOwnMessages(db, { userId: ME, email: 'me@firma.cz' })
  assert.deepEqual(ids(own), ['m2', 'm3', 'm1'])
  assert.deepEqual(plain(own.map(m => m.source)), ['import', 'contact', 'support'])
  for (const m of own) assert.deepEqual(plain(Object.keys(m).sort()), ['created_at', 'id', 'message', 'source', 'subject'])
  // každý dotaz do DB je zúžený na uživatele (user_id) nebo na kontakt bez user_id s e-mailem účtu
  for (const filters of db.calls) {
    const byUser = filters.some(([op, col, val]) => op === 'eq' && col === 'user_id' && val === ME)
    const byEmail = filters.some(([op, col, val]) => op === 'is' && col === 'user_id' && val === null)
      && filters.some(([op, col, val]) => op === 'eq' && col === 'source' && val === 'contact')
      && filters.some(([op, col]) => op === 'ilike' && col === 'email')
    assert.ok(byUser || byEmail, JSON.stringify(filters))
  }
})

test('foreign rows never leak, even if the database ignored every filter', async () => {
  const own = await inbox.loadOwnMessages(fakeDb(rows, { ignoreFilters: true }), { userId: ME, email: 'me@firma.cz' })
  assert.deepEqual(ids(own), ['m2', 'm3', 'm1'])
  assert.equal(JSON.stringify(own).includes('CIZI'), false)
})

test('no user means no query and no messages; LIKE wildcards in the account e-mail are literal', async () => {
  const db = fakeDb(rows)
  for (const userId of [null, undefined, '']) assert.deepEqual(plain(await inbox.loadOwnMessages(db, { userId, email: 'me@firma.cz' })), [])
  assert.equal(db.calls.length, 0)
  assert.equal(inbox.escapeLike('a_b%c\\d@x.cz'), 'a\\_b\\%c\\\\d@x.cz')
  assert.deepEqual(ids(await inbox.loadOwnMessages(fakeDb(rows), { userId: 'user_wild', email: 'a_b@test.cz' })), [])
  // bez platného e-mailu účtu jen zprávy podle user_id
  assert.deepEqual(ids(await inbox.loadOwnMessages(fakeDb(rows), { userId: ME, email: null })), ['m2', 'm1'])
})

test('a database error is reported, not turned into somebody else\'s data', async () => {
  const broken = { from: () => { const q = { select: () => q, eq: () => q, is: () => q, ilike: () => q, order: () => q, limit: () => q, then: r => Promise.resolve({ data: null, error: { message: 'down' } }).then(r) }; return q } }
  await assert.rejects(inbox.loadOwnMessages(broken, { userId: ME, email: 'me@firma.cz' }), /INBOX_QUERY_FAILED/)
})

// ---------- stránka /zpravy ----------
const cs = JSON.parse(fs.readFileSync('src/i18n/messages/cs.json', 'utf8'))
const translator = ns => key => { const v = cs[ns]?.[key]; if (typeof v !== 'string') throw new Error(`missing ${ns}.${key}`); return v }

async function renderMessagesPage(userId) {
  const db = fakeDb(rows, { users })
  const redirects = []
  const page = load('src/app/[locale]/(dashboard)/zpravy/page.tsx', {
    '@clerk/nextjs/server': { auth: async () => ({ userId }) },
    'next-intl/server': { getTranslations: async ns => translator(ns), getLocale: async () => 'cs' },
    'next/navigation': { redirect: href => { redirects.push(href); throw new Error('NEXT_REDIRECT') } },
    '@/lib/supabase': { createServiceClient: () => db },
    '@/lib/runtime-log': { logRuntimeError: () => {} },
  })
  const tree = await page.default()
  return { tree, text: textOf(tree), redirects }
}

test('/zpravy: a regular user sees only their own messages, no redirect', async () => {
  const { text, redirects } = await renderMessagesPage(ME)
  assert.deepEqual(redirects, [])
  for (const own of ['moje-1', 'moje-import', 'moje-kontakt', cs.messagesPage.title, cs.messagesPage.subtitle]) assert.ok(text.includes(own), own)
  assert.equal(/CIZI|admin-1/.test(text), false)
})

test('/zpravy: the admin also sees only their own messages, not everyone\'s', async () => {
  const { text, redirects } = await renderMessagesPage(ADMIN)
  assert.deepEqual(redirects, [])
  assert.ok(text.includes('admin-1'))
  assert.equal(/CIZI|moje-/.test(text), false)
})

test('/zpravy: empty inbox shows the empty state; signed-out render shows nothing', async () => {
  const { text } = await renderMessagesPage('user_nobody')
  assert.ok(text.includes('Zatím žádné zprávy.'))
  assert.equal((await renderMessagesPage(null)).tree, null)
})

test('the all-messages overview is gone: no page lists every inbox_messages row', () => {
  const files = []
  const scan = dir => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) scan(p); else if (/\.(tsx?|mjs)$/.test(e.name)) files.push(p) } }
  scan('src')
  const readers = files.filter(f => /from\('inbox_messages'\)\s*\.select/.test(fs.readFileSync(f, 'utf8')))
  // čte jen osobní schránka (filtr na uživatele) a kontrola vlastní žádosti o import (eq user_id)
  assert.deepEqual(readers.map(f => f.split(path.sep).join('/')).sort(), ['src/app/api/import/request/route.ts', 'src/lib/inbox/own-messages.ts'])
  assert.match(fs.readFileSync('src/app/api/import/request/route.ts', 'utf8'), /from\('inbox_messages'\)\.select\('id'\)\s*\.eq\('id', requestId\)\.eq\('user_id', userId\)/)
  assert.equal(files.some(f => /admin[\\/]zpravy|zpravy[\\/]admin/.test(f)), false)
  const pageSource = fs.readFileSync('src/app/[locale]/(dashboard)/zpravy/page.tsx', 'utf8')
  assert.doesNotMatch(pageSource, /isAdmin|isAppOwner|redirect|SendRemindersButton|CouponsPanel/)
  // e-mail o nové zprávě dál odchází
  for (const route of ['src/app/api/contact/route.ts', 'src/app/api/support/route.ts', 'src/app/api/import/request/route.ts']) assert.match(fs.readFileSync(route, 'utf8'), /notifyOwner\(/)
})

// ---------- nepřihlášený se na /zpravy nedostane ----------
test('signed-out visitors are redirected to sign-in from /zpravy in every locale', async () => {
  const countries = load('src/lib/countries.ts')
  const routing = { locales: countries.LOCALES, defaultLocale: 'cs', localePrefix: 'as-needed', localeDetection: false, localeCookie: false, alternateLinks: false }
  const intl = createIntlMiddleware(routing)
  const middlewareFor = userId => load('src/middleware.ts', {
    '@clerk/nextjs/server': {
      clerkMiddleware: handler => (req, ev) => { const auth = async () => ({ userId }); auth.protect = async () => { if (!userId) throw new Error('protect') }; return handler(auth, req, ev) },
      createRouteMatcher: patterns => request => patterns.some(pattern => new RegExp(`^${pattern.replace(/:locale\(([^)]+)\)/g, '($1)')}$`).test(request.nextUrl.pathname)),
    },
    'next/server': { NextResponse },
    'next-intl/middleware': { __esModule: true, default: () => request => intl(request) },
    '@/i18n/routing': { routing },
    '@/lib/countries': countries,
  }, { __FAKTURO_BLOG_SLUGS__: [] }).default

  for (const [url, signIn] of [['/zpravy', '/sign-in'], ['/en/zpravy', '/en/sign-in'], ['/de/zpravy', '/de/sign-in']]) {
    const response = await middlewareFor(null)(new NextRequest(`https://fakturo.test${url}`), {})
    assert.equal(response.status, 307, url)
    assert.equal(new URL(response.headers.get('location')).pathname, signIn, url)
  }
  const signedIn = await middlewareFor(ME)(new NextRequest('https://fakturo.test/zpravy'), {})
  assert.doesNotMatch(signedIn.headers.get('location') ?? '', /sign-in/)
})

// ---------- menu ----------
test('the Zprávy link is in the menu for every signed-in user', () => {
  const sidebar = fs.readFileSync('src/components/Sidebar.tsx', 'utf8')
  const system = sidebar.slice(sidebar.indexOf("title: 'groupSystem'"), sidebar.indexOf('function NavLinks'))
  assert.match(system, /\{ href: '\/zpravy', label: 'messages', icon: Mail \}/)
  assert.doesNotMatch(sidebar, /isOwner/)
  assert.doesNotMatch(fs.readFileSync('src/app/[locale]/(dashboard)/layout.tsx', 'utf8'), /isOwner|isAdmin/)
  for (const locale of ['cs', 'en', 'de', 'fr', 'es', 'it', 'pl', 'nl', 'pt', 'sk']) {
    const m = JSON.parse(fs.readFileSync(`src/i18n/messages/${locale}.json`, 'utf8'))
    assert.ok(m.sidebar.messages, locale)
    for (const key of ['title', 'subtitle', 'empty', 'loadFailed', 'sourceContact', 'sourceApp', 'sourceImport']) assert.equal(typeof m.messagesPage?.[key], 'string', `${locale}.messagesPage.${key}`)
    for (const key of ['navAdmin', 'adminTitle', 'adminText']) assert.equal(typeof m.settingsPage?.[key], 'string', `${locale}.settingsPage.${key}`)
  }
})

// ---------- upomínky a kupony v Nastavení jen pro admina / vlastníka ----------
async function renderSettings(email) {
  const userId = 'user_settings'
  const db = {
    from(table) {
      const q = { select: () => q, eq: () => q, order: () => q, single: () => q, maybeSingle: () => q,
        then: r => Promise.resolve(table === 'users' ? { data: { plan: 'free', email, full_name: 'Test', reminder_days: null, reminder_tone: null, stripe_subscription_id: null, accountant_token: null }, error: null } : { data: [], error: null }).then(r) }
      return q
    },
  }
  const stripe = load('src/lib/stripe.ts', {
    stripe: { __esModule: true, default: class { } },
    '@/lib/supabase': { createServiceClient: () => db },
    '@/lib/runtime-log': { logRuntimeError: () => {} },
  })
  const mocks = {
    '@clerk/nextjs/server': { auth: async () => ({ userId }) },
    'next-intl/server': { getTranslations: async ns => translator(ns), getLocale: async () => 'cs' },
    'lucide-react': componentStub(),
    '@/lib/userCountry': { getUserRegion: async () => ({ country: { code: 'CZ' } }) },
    '@/lib/supabase': { createServiceClient: () => db },
    '@/lib/stripe': stripe,
    '@/lib/plan': { isPaid: () => false, isPro: plan => plan === 'pro', invoicedClients: async () => new Set(), FREE_CLIENT_LIMIT: 3 },
    '@/lib/subscription': { getSubscriptionSummary: async () => null },
    '@/lib/exportFormats': { exportFormatsFor: () => [] },
    '@/lib/reminderConfig': { DEFAULT_REMINDER_DAYS: [], DEFAULT_REMINDER_TONE: 'friendly', isReminderTone: () => false },
    '@/i18n/navigation': componentStub(),
  }
  for (const name of ['SenderProfilesManager', 'ItemTemplatesManager', 'ReminderSettings', 'UpgradeButton', 'ManageSubscriptionButton', 'BankStatementUpload', 'CursorSettings', 'SetPasswordCard', 'ProUpsell', 'AccountingExport', 'AccountantLink', 'SubscriptionSettings', 'SendRemindersButton', 'CouponsPanel', 'settings/CountrySettings', 'settings/SettingsSection', 'settings/SettingsNav']) mocks[`@/components/${name}`] = componentStub()
  const page = load('src/app/[locale]/(dashboard)/settings/page.tsx', mocks)
  const tree = await page.default()
  const navItems = []
  walk(tree, n => { if (n?.type?.displayName === 'SettingsNav') navItems.push(...n.props.items.map(i => i.id)) })
  return { components: componentsIn(tree), navItems }
}

test('Settings: reminders and coupons only for admin / owner, never for a regular user', async () => {
  const regular = await renderSettings('me@firma.cz')
  assert.equal(regular.components.has('SendRemindersButton'), false)
  assert.equal(regular.components.has('CouponsPanel'), false)
  assert.equal(regular.navItems.includes('sprava'), false)
  assert.ok(regular.components.has('CursorSettings'), 'settings rendered')

  const admin = await renderSettings('jirizahradka95@gmail.com') // admin, ale ne vlastník
  assert.ok(admin.components.has('SendRemindersButton'))
  assert.equal(admin.components.has('CouponsPanel'), false)
  assert.ok(admin.navItems.includes('sprava'))

  const owner = await renderSettings('vaclav.urbanec2@gmail.com')
  assert.ok(owner.components.has('SendRemindersButton'))
  assert.ok(owner.components.has('CouponsPanel'))
})
