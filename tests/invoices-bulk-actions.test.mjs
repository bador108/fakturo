// Hromadné mazání faktur, zavíratelné upozornění „po splatnosti“ a odstraněná nabídka FAKTURO Desktop.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { createRequire } from 'node:module'
import ts from 'typescript'

const require = createRequire(import.meta.url)
const { IntlMessageFormat } = require('intl-messageformat')

function compile(file, mocks = {}) {
  const module = { exports: {} }
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText
  vm.runInNewContext(code, {
    module, exports: module.exports,
    require: name => Object.hasOwn(mocks, name) ? mocks[name] : require(name),
    URL, Request, Response, Headers, JSON, Map, Set, console, process: { env: { NODE_ENV: 'test' } },
  })
  return module.exports
}

const bulk = compile('src/lib/invoices/bulk-delete.ts')
const overdue = compile('src/lib/invoices/overdue-dismissal.ts')
const plain = value => JSON.parse(JSON.stringify(value))
const uuid = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`

test('bulk delete input: ids must be UUIDs, deduplicated, at most 100', () => {
  for (const body of [null, {}, { ids: [] }, { ids: 'x' }, { ids: ['not-a-uuid'] }, { ids: [uuid(1), 5] }]) {
    assert.deepEqual(plain(bulk.parseBulkDeleteBody(body)), { error: 'INVALID' })
  }
  assert.equal(bulk.MAX_BULK_DELETE, 100)
  const hundred = Array.from({ length: 100 }, (_, i) => uuid(i + 1))
  assert.equal(bulk.parseBulkDeleteBody({ ids: hundred }).ids.length, 100)
  assert.deepEqual(plain(bulk.parseBulkDeleteBody({ ids: [...hundred, uuid(101)] })), { error: 'TOO_MANY' })
  assert.deepEqual(plain(bulk.parseBulkDeleteBody({ ids: [uuid(1), uuid(1).toUpperCase()] }).ids), [uuid(1)])
})

test('bulk deletable rule is exactly the single-delete rule (drafts and quotes only)', () => {
  const lifecycle = fs.readFileSync('src/lib/invoiceLifecycle.ts', 'utf8')
  assert.match(lifecycle, /return inv\.status !== 'draft' && inv\.invoice_type !== 'nabidka'/)
  for (const status of ['draft', 'sent', 'paid', 'cancelled']) for (const invoice_type of ['faktura', 'nabidka', 'zalohova', 'opravny', 'ddpp']) {
    const locked = status !== 'draft' && invoice_type !== 'nabidka'
    assert.equal(bulk.isBulkDeletable({ status, invoice_type }), !locked, `${status}/${invoice_type}`)
  }
})

function bulkRoute({ userId = 'user_owner', rows, rpcError = {} } = {}) {
  const calls = { rpc: [], reads: 0 }
  const db = {
    from(table) {
      assert.equal(table, 'invoices')
      const filters = {}
      const query = {
        select() { return query },
        eq(column, value) { filters[column] = value; return query },
        in(column, values) {
          calls.reads++
          assert.equal(column, 'id')
          assert.equal(filters.user_id, userId, 'ownership filter uses the Clerk session user')
          return Promise.resolve({ data: rows.filter(r => r.user_id === filters.user_id && values.includes(r.id)).map(({ id, status, invoice_type }) => ({ id, status, invoice_type })), error: null })
        },
      }
      return query
    },
    async rpc(name, args) {
      assert.equal(name, 'delete_invoice_atomic')
      calls.rpc.push(args)
      return { data: true, error: rpcError[args.p_invoice_id] ?? null }
    },
  }
  const { isSameOriginRequest } = compile('src/lib/ai/origin.ts')
  const route = compile('src/app/api/invoices/bulk-delete/route.ts', {
    '@clerk/nextjs/server': { auth: async () => ({ userId }) },
    'next/server': { NextResponse: { json: (body, init) => Response.json(body, init) } },
    '@/lib/supabase': { createServiceClient: () => db },
    '@/lib/apiLocale': { apiT: async () => (key, values) => values ? `${key}:${JSON.stringify(values)}` : key },
    '@/lib/ai/origin': { isSameOriginRequest },
    '@/lib/invoiceLifecycle': { isLocked: inv => inv.status !== 'draft' && inv.invoice_type !== 'nabidka' },
    '@/lib/invoices/bulk-delete': bulk,
  })
  return { POST: route.POST, calls }
}

const post = (ids, origin = 'https://fakturo.online') => new Request('https://fakturo.online/api/invoices/bulk-delete', {
  method: 'POST', headers: { 'Content-Type': 'application/json', host: 'fakturo.online', ...(origin && { Origin: origin }) }, body: JSON.stringify({ ids }),
})

test('bulk delete endpoint deletes only own drafts/quotes and reports every id', async () => {
  const rows = [
    { id: uuid(1), user_id: 'user_owner', status: 'draft', invoice_type: 'faktura' },
    { id: uuid(2), user_id: 'user_owner', status: 'sent', invoice_type: 'nabidka' },
    { id: uuid(3), user_id: 'user_owner', status: 'sent', invoice_type: 'faktura' },
    { id: uuid(4), user_id: 'user_owner', status: 'paid', invoice_type: 'faktura' },
    { id: uuid(5), user_id: 'user_attacker_victim', status: 'draft', invoice_type: 'faktura' },
    { id: uuid(6), user_id: 'user_owner', status: 'draft', invoice_type: 'faktura' },
  ]
  const { POST, calls } = bulkRoute({ rows, rpcError: { [uuid(6)]: { code: '55000' } } })
  const response = await POST(post([uuid(1), uuid(2), uuid(3), uuid(4), uuid(5), uuid(6), uuid(7)]))
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('Cache-Control'), 'private, no-store')
  const body = await response.json()
  assert.deepEqual(body.deleted, [uuid(1), uuid(2)])
  assert.deepEqual(body.locked.sort(), [uuid(3), uuid(4), uuid(6)])
  assert.deepEqual(body.notFound.sort(), [uuid(5), uuid(7)], 'foreign invoice looks like a missing one')
  assert.deepEqual(body.failed, [])
  // Cizí ani vystavená faktura se do mazací funkce vůbec nedostane; mazání vždy nese user_id ze session.
  assert.deepEqual(calls.rpc.map(c => c.p_invoice_id), [uuid(1), uuid(2), uuid(6)])
  assert.ok(calls.rpc.every(c => c.p_user_id === 'user_owner'))
})

test('bulk delete endpoint: auth, CSRF origin and the 100 limit are enforced before any database work', async () => {
  const rows = [{ id: uuid(1), user_id: 'user_owner', status: 'draft', invoice_type: 'faktura' }]
  let route = bulkRoute({ userId: null, rows })
  assert.equal((await route.POST(post([uuid(1)]))).status, 401)
  route = bulkRoute({ rows })
  assert.equal((await route.POST(post([uuid(1)], 'https://attacker.test'))).status, 403)
  const tooMany = await route.POST(post(Array.from({ length: 101 }, (_, i) => uuid(i + 1))))
  assert.equal(tooMany.status, 400)
  assert.equal((await tooMany.json()).code, 'TOO_MANY')
  assert.equal((await route.POST(post(['x']))).status, 400)
  assert.equal(route.calls.reads, 0)
  assert.equal(route.calls.rpc.length, 0)
})

function memoryStorage() {
  const data = new Map()
  return { getItem: k => data.has(k) ? data.get(k) : null, setItem: (k, v) => data.set(k, String(v)), data }
}

test('overdue alert: dismissing hides it until a NEW invoice becomes overdue', () => {
  const storage = memoryStorage()
  const scope = 'a'.repeat(64)
  const four = ['i1', 'i2', 'i3', 'i4']
  assert.equal(overdue.shouldShowOverdueAlert(four, overdue.readDismissedOverdue(scope, storage)), true)
  overdue.writeDismissedOverdue(scope, four, storage)
  assert.equal(overdue.shouldShowOverdueAlert(four, overdue.readDismissedOverdue(scope, storage)), false)
  // Jedna faktura zaplacená → pořád nic nového, upozornění zůstává skryté.
  assert.equal(overdue.shouldShowOverdueAlert(['i1', 'i3', 'i4'], overdue.readDismissedOverdue(scope, storage)), false)
  // Nová faktura po splatnosti → upozornění se vrátí.
  assert.equal(overdue.shouldShowOverdueAlert([...four, 'i5'], overdue.readDismissedOverdue(scope, storage)), true)
  // Jiný účet ve stejném prohlížeči zavření nesdílí; poškozená hodnota upozornění neschová.
  assert.equal(overdue.shouldShowOverdueAlert(four, overdue.readDismissedOverdue('b'.repeat(64), storage)), true)
  storage.setItem(overdue.overdueDismissKey(scope), '{bad')
  assert.equal(overdue.shouldShowOverdueAlert(four, overdue.readDismissedOverdue(scope, storage)), true)
  assert.equal(overdue.shouldShowOverdueAlert([], []), false)
  assert.equal(overdue.shouldShowOverdueAlert(four, overdue.readDismissedOverdue(scope, null)), true)
})

test('dashboard renders the dismissible overdue alert and never changes invoices', () => {
  const page = fs.readFileSync('src/app/[locale]/(dashboard)/dashboard/page.tsx', 'utf8')
  assert.match(page, /<OverdueAlert[\s\S]*overdueIds=\{overdueIds\}[\s\S]*dismissLabel=\{t\('overdueDismiss'\)\}/)
  const alert = fs.readFileSync('src/components/dashboard/OverdueAlert.tsx', 'utf8')
  assert.match(alert, /aria-label=\{dismissLabel\}/)
  assert.match(alert, /href="\/invoices\?filter=overdue"/)
  assert.doesNotMatch(alert, /fetch\(/, 'dismissing is local only, invoices stay untouched')
})

test('invoice list offers select-all, a counted delete and a confirmation dialog', () => {
  const list = fs.readFileSync('src/app/[locale]/(dashboard)/invoices/page.tsx', 'utf8')
  assert.match(list, /fetch\('\/api\/invoices\/bulk-delete', \{ method: 'POST'/)
  assert.match(list, /isBulkDeletable/)
  assert.match(list, /<BulkDeleteDialog/)
  assert.match(list, /t\('bulk\.selectAll'\)/)
  const cs = JSON.parse(fs.readFileSync('src/i18n/messages/cs.json', 'utf8'))
  assert.equal(new IntlMessageFormat(cs.invoiceList.bulk.confirmTitle, 'cs').format({ count: 3 }), 'Opravdu smazat 3 faktury?')
  assert.equal(new IntlMessageFormat(cs.invoiceList.bulk.confirmTitle, 'cs').format({ count: 5 }), 'Opravdu smazat 5 faktur?')
  assert.equal(cs.invoiceList.bulk.confirmBody, 'Tuto akci nelze vrátit.')
  const shape = obj => JSON.stringify(Object.keys(obj).sort())
  for (const file of fs.readdirSync('src/i18n/messages')) {
    const messages = JSON.parse(fs.readFileSync(path.join('src/i18n/messages', file), 'utf8'))
    assert.equal(shape(messages.invoiceList.bulk), shape(cs.invoiceList.bulk), file)
    assert.ok(messages.dashboard.overdueDismiss, file)
    assert.ok(messages.api.bulkDeleteTooMany, file)
    for (const value of Object.values(messages.invoiceList.bulk)) new IntlMessageFormat(value, file.slice(0, 2)).format({ count: 2, number: 'X' })
  }
})

function sourceFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name)
    return entry.isDirectory() ? sourceFiles(full) : /\.(tsx?|json)$/.test(entry.name) ? [full] : []
  })
}

test('FAKTURO Desktop is no longer offered for download anywhere on the web', () => {
  assert.equal(fs.existsSync('src/components/desktop/WindowsApp.tsx'), false)
  assert.equal(fs.existsSync('src/app/api/desktop/release/route.ts'), false)
  for (const file of sourceFiles('src')) {
    if (file.includes(path.join('api', 'desktop', 'download'))) continue
    const source = fs.readFileSync(file, 'utf8')
    assert.doesNotMatch(source, /WindowsApp|\/api\/desktop\/(download|release)|Stáhnout FAKTURO Desktop|Download FAKTURO Desktop/, file)
  }
  // PWA instalace zůstává.
  assert.match(fs.readFileSync('src/components/Sidebar.tsx', 'utf8'), /<InstallAppButton/)
  // Už nainstalované aplikace se dál přihlašují.
  for (const file of ['src/app/api/desktop/connect/route.ts', 'src/app/api/desktop/status/route.ts']) assert.ok(fs.existsSync(file), file)
})
