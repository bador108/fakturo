const { test } = require('node:test')
const assert = require('node:assert/strict')
const { startConnection, validConnection, sealTicket, openTicket } = require('../handoff.cjs')
const { isAppUrl, isSignInUrl, isDownloadUrl, externalUrl } = require('../navigation.cjs')

const now = 1_800_000_000_000
const origin = 'https://fakturo.online'

test('Only the requesting app can decrypt the one-use credential', () => {
  const app = startConnection(now)
  const otherApp = startConnection(now)
  const callback = sealTicket(app, 'private-clerk-ticket', now)
  assert.equal(validConnection(app), true)
  assert.equal(callback.includes('private-clerk-ticket'), false)
  assert.deepEqual(openTicket(app, callback, now + 1000), { ticket: 'private-clerk-ticket', expiresAt: now + 90_000 })
  assert.throws(() => openTicket(otherApp, callback, now))
  assert.throws(() => openTicket({ ...otherApp, state: app.state }, callback, now))
})

test('Expired, modified, malformed and unrequested callbacks cannot sign in', () => {
  const app = startConnection(now)
  const callback = sealTicket(app, 'ticket', now)
  for (const value of [undefined, '', 'fakturo://open', callback.replace('auth?', 'attacker?'), callback + '&extra=1', callback + '&state=' + app.state, callback + '#fragment', callback.replace('fakturo:', 'https:'), callback.replace('auth?', 'user@auth?'), callback.replace('auth?', 'auth:100?')]) assert.throws(() => openTicket(app, value, now))
  assert.throws(() => openTicket(null, callback, now))
  assert.throws(() => openTicket(app, callback, now + 90_001))
  assert.throws(() => openTicket(app, sealTicket(app, 'ticket', now + 300_001), now + 300_001))
  const url = new URL(callback)
  const packet = JSON.parse(Buffer.from(url.searchParams.get('packet'), 'base64url').toString())
  for (const change of [{ expiresAt: now + 89_000 }, { data: 'AAAA' }, { tag: Buffer.alloc(16).toString('base64url') }, { iv: 'AA' }, { key: startConnection(now).key }]) {
    url.searchParams.set('packet', Buffer.from(JSON.stringify({ ...packet, ...change })).toString('base64url'))
    assert.throws(() => openTicket(app, url.href, now))
  }
  for (const invalid of [null, {}, { state: 'x', key: app.key }, { state: app.state, key: 'B'.repeat(87) }, { state: app.state, key: app.key + '=' }]) assert.equal(validConnection(invalid), false)
})

test('The native window contains dashboard routes, not marketing or foreign pages', () => {
  for (const path of ['/dashboard', '/invoices/new', '/en/clients', '/cs/expenses', '/sk/settings', '/desktop/start', '/en/desktop/callback']) assert.equal(isAppUrl(origin + path, origin), true, path)
  for (const value of [origin, origin + '/', origin + '/cenik', origin + '/checkout', origin + '/desktop/connect', origin + '/sign-in', origin + '.attacker.test/dashboard', 'https://attacker.test/dashboard', 'javascript:alert(1)', 'https://u:p@fakturo.online/dashboard', origin + '/invoices/../../blog']) assert.equal(isAppUrl(value, origin), false, value)
  assert.equal(isSignInUrl(origin + '/en/sign-in?returnTo=foo', origin), true)
  assert.equal(isSignInUrl('https://attacker.test/sign-in', origin), false)
  assert.equal(isSignInUrl(origin + '/sign-in-evil', origin), false)
})

test('Only web and email links can reach the system browser', () => {
  assert.equal(externalUrl('https://checkout.stripe.com/pay/test'), 'https://checkout.stripe.com/pay/test')
  assert.equal(externalUrl('mailto:info@example.test'), 'mailto:info@example.test')
  for (const value of ['file:///C:/Windows/System32/cmd.exe', 'powershell:command', 'javascript:alert(1)', 'ms-settings:privacy', 'fakturo://auth', 'http://localhost:3000', 'https://127.0.0.1', 'https://localhost', 'https://[::1]', 'https://u:p@attacker.test', 'mailto:user@example.test%0D%0Afoo', 'not a url']) assert.equal(externalUrl(value), null, value)
})

test('Invoice PDFs, accounting exports and receipts use the authenticated app session', () => {
  for (const path of ['/api/pdf/invoice-1', '/api/export/json/invoice-1', '/api/export/pohoda?year=2026', '/api/expenses/expense-1/receipt']) assert.equal(isDownloadUrl(origin + path, origin), true)
  for (const path of ['/api/desktop/connect', '/api/expenses', '/api/stripe/portal', '/api/export-evil']) assert.equal(isDownloadUrl(origin + path, origin), false)
  assert.equal(isDownloadUrl('https://attacker.test/api/pdf/invoice-1', origin), false)
})
