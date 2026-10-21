import test, { before, beforeEach, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import { createRequire } from 'node:module'
import { File } from 'node:buffer'
import ts from 'typescript'
import { PGlite } from '@electric-sql/pglite'

const require = createRequire(import.meta.url)
function compile(file, mocks = {}) {
  const module = { exports: {} }
  const source = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  vm.runInNewContext(source, { module, exports: module.exports, require: name => {
    if (name in mocks) return mocks[name]
    if (['clsx', 'tailwind-merge', 'node:crypto'].includes(name)) return require(name)
    throw new Error(`Unexpected dependency: ${name}`)
  }, Response, Request, File, FormData, console: { error() {} } })
  return module.exports
}
const parseUtils = compile('src/lib/import/parse-utils.ts')
const sanitize = compile('src/lib/import/sanitize.ts', { './parse-utils': parseUtils })
const utils = compile('src/lib/utils.ts')
const runtimeLog = compile('src/lib/runtime-log.ts')
let db
before(async () => {
  db = new PGlite()
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create table public.users(id text primary key, email text, full_name text);
    create table public.clients(id uuid primary key default gen_random_uuid(), user_id text not null references users(id),
      name text not null, ico text, dic text, email text, phone text, address text, city text, zip text, country text default 'CZ');
    create table public.invoices(id uuid primary key default gen_random_uuid(), user_id text not null references users(id),
      invoice_number text not null, invoice_type text not null default 'faktura', status text not null default 'draft' check(status in ('draft','sent','paid','cancelled')),
      sender_name text not null, sender_address text, sender_city text, sender_zip text, sender_country text default 'CZ',
      sender_ico text, sender_dic text, sender_email text, sender_phone text, sender_bank text, sender_iban text,
      client_name text not null, client_address text, client_city text, client_zip text, client_country text default 'CZ', client_ico text, client_dic text, client_email text,
      issue_date date not null, due_date date not null, duzp date, currency text default 'CZK', vat_payer boolean default true, reverse_charge boolean default false,
      vat_rate numeric(5,2) not null default 21, subtotal numeric(12,2) not null default 0, vat_amount numeric(12,2) not null default 0,
      total numeric(12,2) not null default 0, variable_symbol text, notes text, payment_method text,
      created_at timestamptz default now(), updated_at timestamptz default now(), unique(user_id,invoice_number));
    create table public.invoice_items(id uuid primary key default gen_random_uuid(), invoice_id uuid references invoices(id) on delete cascade,
      position integer not null default 0, description text not null, quantity numeric(10,3) not null default 1,
      unit text not null default 'ks', unit_price numeric(12,2) not null, vat_rate numeric(5,2), total numeric(12,2) generated always as (quantity * unit_price) stored);
    create table public.recurring_invoices(id uuid primary key default gen_random_uuid(), user_id text references users(id),
      is_active boolean default true, next_date date not null, updated_at timestamptz default now());
    insert into users(id,email,full_name) values ('owner','owner@example.test','Owner'),('other','other@example.test','Other');
    grant usage on schema public to anon,authenticated,service_role;
    grant all on all tables in schema public to anon,authenticated,service_role;
  `)
  for (const file of ['migration17_atomic_invoices.sql', 'migration20_atomic_import.sql']) await db.exec(fs.readFileSync(`supabase/${file}`, 'utf8'))
})
beforeEach(async () => { await db.exec('truncate public.invoice_items, public.invoices, public.clients') })
after(async () => { await db?.close() })
async function one(sql, args = []) { return (await db.query(sql, args)).rows[0] }

function api({ userId = 'owner', plan = 'pro', fallbackError = false } = {}) {
  let rpcCalls = 0
  const client = {
    rpc: async (name, params) => {
      assert.equal(name, 'import_account_batch_atomic')
      assert.equal(params.p_user_id, userId)
      rpcCalls++
      try {
        return { data: (await one('select import_account_batch_atomic($1,$2::jsonb,$3::jsonb,$4) as value',
          [params.p_user_id, JSON.stringify(params.p_invoices), JSON.stringify(params.p_clients), params.p_client_limit])).value, error: null }
      } catch (error) { return { data: null, error: { code: error.code, message: error.message } } }
    },
    from(table) {
      // The only non-RPC reads are the verified account's fallback sender profile.
      assert.ok(['sender_profiles', 'users'].includes(table), `No direct write/read path for ${table}`)
      const query = { select() { return this }, eq(name, value) { assert.equal(name, table === 'users' ? 'id' : 'user_id'); assert.equal(value, userId); return this }, order() { return this }, limit() { return this },
        maybeSingle: async () => ({ data: null, error: fallbackError ? { code: 'OFFLINE' } : null }), single: async () => ({ data: { full_name: 'Saved supplier', email: 'supplier@example.test' } }) }
      return query
    },
  }
  const handler = compile('src/app/api/import/route.ts', {
    '@clerk/nextjs/server': { auth: async () => ({ userId }) },
    'next/server': { NextResponse: { json: (value, init) => Response.json(value, init) } },
    '@/lib/supabase': { createServiceClient: () => client }, '@/lib/ensureUser': { ensureUser: async () => {} },
    '@/lib/plan': { getUserPlan: async () => plan, isPaid: value => ['start', 'pro'].includes(value), FREE_CLIENT_LIMIT: 5 },
    '@/lib/utils': utils, '@/lib/import/sanitize': sanitize, '@/lib/apiLocale': { apiT: async () => key => key },
    '@/lib/runtime-log': runtimeLog,
  }).POST
  return {
    call: (items, kind = 'invoices', status = 'paid') => handler(new Request('https://fakturo.test/api/import', {
      method: 'POST', body: JSON.stringify({ kind, items, status, user_id: 'attacker-supplied-owner' }),
    })), rpcCalls: () => rpcCalls,
  }
}
const invoice = (number, patch = {}) => ({
  invoice_number: number, issue_date: '2025-12-30', due_date: '2026-01-14', currency: 'CZK', vat_payer: true,
  sender: { name: 'Historical supplier', country: 'CZ' }, client: { name: 'Historical client', ico: '12345678', country: 'CZ' },
  items: [{ description: 'Original service', quantity: 2, unit: 'hour', unit_price: 100, vat_rate: 15 }], ...patch,
})

test('Actual import API commits header, all items and clients together, retaining paid status and historical totals', async () => {
  const response = await api().call([invoice('HIST-1', { paid: false, subtotal: 201.25, vat_amount: 30.19, total: 231.44 })])
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { imported: 1, duplicates: 0, invalid: 0, clientsCreated: 1, clientsSkippedByLimit: 0 })
  assert.deepEqual(await one('select user_id,status,subtotal::text,vat_amount::text,total::text from invoices'), { user_id: 'owner', status: 'sent', subtotal: '201.25', vat_amount: '30.19', total: '231.44' })
  assert.equal((await one('select vat_rate::text from invoice_items')).vat_rate, '15.00')
  assert.equal((await one('select user_id from clients')).user_id, 'owner')
})

test('Numeric failure in a later invoice rolls back the whole batch and permits a clean retry', async () => {
  const instance = api()
  const good = invoice('ROLLBACK-1')
  const bad = invoice('ROLLBACK-2', { items: [{ description: 'Overflow', quantity: 999999999, unit_price: 1, vat_rate: 21 }] })
  const failed = await instance.call([good, bad])
  assert.equal(failed.status, 500)
  assert.equal((await failed.json()).error, 'importFailed')
  for (const table of ['invoices', 'invoice_items', 'clients']) assert.equal((await one(`select count(*)::int as n from ${table}`)).n, 0, table)
  assert.equal((await instance.call([good, invoice('ROLLBACK-2')])).status, 200)
  assert.equal((await one('select count(*)::int as n from invoices')).n, 2)
})

test('Client insertion failure also rolls back the imported invoice and its items', async () => {
  await db.exec("create or replace function public.reject_import_client() returns trigger language plpgsql as $$ begin raise exception 'Fixture client failure'; end; $$; create trigger reject_import_client before insert on clients for each row execute function reject_import_client();")
  try {
    assert.equal((await api().call([invoice('CLIENT-FAIL')])).status, 500)
    assert.equal((await one('select count(*)::int as n from invoices')).n, 0)
    assert.equal((await one('select count(*)::int as n from invoice_items')).n, 0)
  } finally { await db.exec('drop trigger reject_import_client on clients; drop function public.reject_import_client()') }
})

test('A historical invoice with 200 items retains every item and its original ordering', async () => {
  const items = Array.from({ length: 200 }, (_, i) => ({ description: `Item ${i}`, quantity: 1, unit_price: 1, vat_rate: 10 }))
  assert.equal((await api().call([invoice('LARGE-HISTORY', { items })])).status, 200)
  assert.deepEqual(await one('select count(*)::int as n,min(position) as first,max(position) as last from invoice_items'), { n: 200, first: 0, last: 199 })
})

test('Oversized or partially malformed invoices are counted as invalid rather than silently losing lines', async () => {
  const goodItem = { description: 'Valid line', quantity: 1, unit_price: 1, vat_rate: 21 }
  const instance = api()
  const response = await instance.call([
    invoice('TOO-MANY', { items: Array.from({ length: 201 }, () => goodItem) }),
    invoice('BROKEN-LINE', { items: [goodItem, { ...goodItem, quantity: 'not-a-number' }], total: 1234 }),
  ])
  assert.equal(response.status, 200)
  assert.equal((await response.json()).invalid, 2)
  assert.equal(instance.rpcCalls(), 0)
  assert.equal((await one('select count(*)::int as n from invoices')).n, 0)
})

test('Duplicate and concurrent import retries skip existing numbers without modifying customer data', async () => {
  const instance = api()
  const inputs = [invoice('ONCE'), invoice('ONCE', { total: 999 })]
  const [a, b] = await Promise.all([instance.call(inputs), instance.call(inputs)])
  const results = [await a.json(), await b.json()]
  assert.deepEqual(results.map(r => r.imported).sort(), [0, 1])
  assert.deepEqual(results.map(r => r.duplicates).sort(), [1, 2])
  assert.equal((await one('select count(*)::int as n from invoices')).n, 1)
  assert.equal((await one('select total::text from invoices')).total, '230.00')
  assert.equal((await one('select count(*)::int as n from invoice_items')).n, 1)
})

test('Verified account scope prevents another account invoice from suppressing or receiving the import', async () => {
  assert.equal((await api({ userId: 'other' }).call([invoice('SHARED-NUMBER')])).status, 200)
  const result = await (await api().call([invoice('SHARED-NUMBER')])).json()
  assert.equal(result.imported, 1)
  assert.equal((await one('select count(*)::int as n from invoices')).n, 2)
  assert.equal((await one("select count(*)::int as n from clients where user_id='owner'")).n, 1)
})

test('Free client limit and normalized-name/IČO deduplication are checked inside the batch transaction', async () => {
  await db.query("insert into clients(user_id,name,ico) values('owner','Existing client','12345678')")
  const parties = [{ name: 'Renamed client', ico: '12345678' }, { name: 'Žluťoučký kůň s.r.o.' }, { name: 'Zlutoucky kun' },
    ...Array.from({ length: 6 }, (_, i) => ({ name: `New customer ${i}` }))]
  const results = await (await api({ plan: 'free' }).call(parties, 'clients')).json()
  assert.equal(results.imported, 4)
  assert.equal(results.duplicates, 2)
  assert.equal(results.clientsSkippedByLimit, 3)
  assert.equal((await one("select count(*)::int as n from clients where user_id='owner'")).n, 5)
  assert.equal((await one('select import_client_name_key($1) as key', ['Žluťoučký kůň s.r.o.'])).key, parseUtils.nameKey('Žluťoučký kůň s.r.o.'))
})

test('Missing sender uses the verified account fallback and invalid invoices never invoke persistence', async () => {
  const instance = api()
  const invalid = await instance.call([{}])
  assert.equal((await invalid.json()).invalid, 1)
  assert.equal(instance.rpcCalls(), 0)
  assert.equal((await instance.call([invoice('FALLBACK', { sender: undefined })], 'invoices', 'sent')).status, 200)
  assert.equal((await one('select sender_name,status from invoices')).sender_name, 'Saved supplier')
  const unauthorized = api({ userId: null })
  assert.equal((await unauthorized.call([invoice('NO-AUTH')])).status, 401)
  assert.equal(unauthorized.rpcCalls(), 0)
  const unavailable = api({ fallbackError: true })
  assert.equal((await unavailable.call([invoice('BAD-FALLBACK', { sender: undefined })])).status, 500)
  assert.equal(unavailable.rpcCalls(), 0)
})

test('Anonymous and authenticated database roles cannot invoke the private import function', async () => {
  for (const role of ['anon', 'authenticated']) {
    await db.exec(`set role ${role}`)
    try { await assert.rejects(db.query("select import_account_batch_atomic('owner','[]','[]',null)"), /permission denied/) }
    finally { await db.exec('reset role') }
  }
})

function manualApi(failure = null) {
  let uploads = [], removed = [], persisted = [], notifications = 0
  const storage = {
    upload: async path => { if (failure === 'upload-second' && uploads.length === 1) return { error: {} }; uploads.push(path); return { error: null } },
    createSignedUrl: async path => failure === 'signed-link' ? { error: {}, data: null } : { error: null, data: { signedUrl: `https://storage.example.test/${path}?token=fixture` } },
    remove: async paths => { removed.push(...paths); return { error: failure === 'cleanup' ? {} : null } },
  }
  const { POST } = compile('src/app/api/import/request/route.ts', {
    '@clerk/nextjs/server': { auth: async () => ({ userId: 'owner' }), currentUser: async () => ({ emailAddresses: [{ emailAddress: 'owner@example.test' }] }) },
    'next/server': { NextResponse: { json: (value, init) => Response.json(value, init) } },
    '@/lib/ensureUser': { ensureUser: async () => {} }, '@/lib/apiLocale': { apiT: async () => key => key },
    '@/lib/runtime-log': runtimeLog,
    '@/lib/notifyOwner': { notifyOwner: async () => { notifications++; if (failure === 'notification') throw new Error('Offline') } },
    '@/lib/supabase': { createServiceClient: () => ({ storage: { from: () => storage }, from: table => {
      assert.equal(table, 'inbox_messages')
      return {
        insert: async value => {
          if (failure === 'inbox' || failure === 'cleanup' || failure === 'database-unavailable') return { error: {} }
          persisted.push(value)
          return { error: failure === 'lost-ack' ? {} : null }
        },
        select() { return this },
        eq(name, value) { assert.ok(name === 'id' || name === 'user_id'); if (name === 'user_id') assert.equal(value, 'owner'); return this },
        maybeSingle: async () => ({ data: persisted[0] ? { id: persisted[0].id } : null, error: failure === 'database-unavailable' ? {} : null }),
      }
    } }) },
  })
  return { call: () => {
    const form = new FormData()
    for (let i = 0; i < 2; i++) form.append('files', new File(['fixture'], 'duplicate.csv', { type: 'text/csv' }))
    form.append('source', 'Original app')
    return POST(new Request('https://fakturo.test/api/import/request', { method: 'POST', body: form }))
  }, uploads: () => uploads, removed: () => removed, persisted: () => persisted, notifications: () => notifications }
}

test('Manual import reports persistence failures and removes only files from the failed request', async () => {
  for (const failure of ['upload-second', 'signed-link', 'inbox', 'cleanup']) {
    const instance = manualApi(failure)
    const response = await instance.call()
    assert.equal(response.status, 500, failure)
    for (const path of instance.uploads()) assert.ok(instance.removed().includes(path))
    assert.equal(instance.persisted().length, 0)
    assert.equal(instance.notifications(), 0)
    for (const path of instance.uploads()) assert.match(path, /^owner\/[0-9a-f-]{36}-duplicate\.csv$/)
  }
})

test('Manual import success means a durable inbox record; notification failure preserves it and same-name files', async () => {
  const instance = manualApi('notification')
  assert.equal((await instance.call()).status, 200)
  assert.equal(instance.persisted().length, 1)
  assert.equal(instance.persisted()[0].user_id, 'owner')
  assert.equal(instance.uploads().length, 2)
  assert.equal(new Set(instance.uploads()).size, 2)
  assert.equal(instance.removed().length, 0)
  assert.equal(instance.notifications(), 1)
})

test('Manual import keeps durable files after a lost insert acknowledgement, and retains files when status is uncertain', async () => {
  const committed = manualApi('lost-ack')
  assert.equal((await committed.call()).status, 200)
  assert.equal(committed.persisted().length, 1)
  assert.equal(committed.removed().length, 0)
  const uncertain = manualApi('database-unavailable')
  assert.equal((await uncertain.call()).status, 503)
  assert.equal(uncertain.removed().length, 0)
})
