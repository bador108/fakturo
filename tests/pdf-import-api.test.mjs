import test, { before, beforeEach, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import { createRequire } from 'node:module'
import { File } from 'node:buffer'
import ts from 'typescript'
import * as unpdf from 'unpdf'
import { PGlite } from '@electric-sql/pglite'

const require = createRequire(import.meta.url)
function compile(file, mocks = {}) {
  const module = { exports: {} }
  const source = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  vm.runInNewContext(source, { module, exports: module.exports, require: name => {
    if (name in mocks) return mocks[name]
    throw new Error(`Unexpected dependency: ${name} (from ${file})`)
  }, Response, Request, File, FormData, TextDecoder, TextEncoder, crypto, URL, Uint8Array, console: { error() {} } })
  return module.exports
}

const parseUtils = compile('src/lib/import/parse-utils.ts')
const pdfInvoice = compile('src/lib/import/pdf-invoice.ts', { './parse-utils': parseUtils })
const pdfText = compile('src/lib/import/pdf-text.ts', { unpdf })
const pdfSanitize = compile('src/lib/import/pdf-sanitize.ts', { './parse-utils': parseUtils })
const pdfServer = compile('src/lib/import/pdf-server.ts')
const runtimeLog = compile('src/lib/runtime-log.ts')

const fixture = name => fs.readFileSync(`tests/fixtures/pdf-invoices/${name}.pdf`)
let db
const storage = new Map()
let removed = []

before(async () => {
  db = new PGlite()
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema storage;
    create table storage.buckets(id text primary key, name text, public boolean default false, file_size_limit bigint, allowed_mime_types text[]);
    create table public.users(id text primary key, email text, full_name text);
    create table public.sender_profiles(id uuid primary key default gen_random_uuid(), user_id text, name text, ico text, dic text, email text, phone text,
      address text, city text, zip text, country text, bank_account text, iban text, is_default boolean default false);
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
    insert into sender_profiles(user_id,name,ico,is_default) values ('owner','Truhlářství Vlček','12345679',true);
    grant usage on schema public to anon,authenticated,service_role;
    grant all on all tables in schema public to anon,authenticated,service_role;
  `)
  for (const file of ['migration17_atomic_invoices.sql', 'migration20_atomic_import.sql', 'migration22_pdf_import.sql']) await db.exec(fs.readFileSync(`supabase/${file}`, 'utf8'))
})
beforeEach(async () => {
  await db.exec('truncate public.invoice_items, public.invoices, public.clients')
  storage.clear()
  removed = []
})
after(async () => { await db?.close() })
async function one(sql, args = []) { return (await db.query(sql, args)).rows[0] }

// Minimální náhrada Supabase klienta nad skutečnou databází: jen čtení, které routy používají, RPC a úložiště.
function makeClient({ failRpc = false } = {}) {
  return {
    rpc: async (name, params) => {
      assert.equal(name, 'import_pdf_invoice_atomic')
      if (failRpc) return { data: null, error: { code: 'XX000', message: 'Fixture failure' } }
      try {
        const row = await one('select import_pdf_invoice_atomic($1,$2::jsonb,$3::jsonb,$4,$5,$6::jsonb,$7) as value',
          [params.p_user_id, JSON.stringify(params.p_header), JSON.stringify(params.p_items), params.p_file_path, params.p_file_name,
            params.p_client ? JSON.stringify(params.p_client) : null, params.p_client_limit])
        return { data: row.value, error: null }
      } catch (error) { return { data: null, error: { code: error.code, message: error.message } } }
    },
    from(table) {
      assert.ok(['invoices', 'clients', 'sender_profiles', 'users'].includes(table), `unexpected table ${table}`)
      const where = []; const args = []; let orderBy = ''; let cols = '*'; let max = null
      const q = {
        select(c) { assert.match(c, /^[a-z_, *]+$/); cols = c; return q },
        eq(c, v) { assert.match(c, /^[a-z_]+$/); args.push(v); where.push(`${c} = $${args.length}`); return q },
        order(c, o) { assert.match(c, /^[a-z_]+$/); orderBy = ` order by ${c} ${o?.ascending === false ? 'desc' : 'asc'}`; return q },
        limit(n) { max = n; return q },
        async maybeSingle() { return run() },
        async single() { return run() },
      }
      async function run() {
        const sql = `select ${cols} from public.${table}${where.length ? ` where ${where.join(' and ')}` : ''}${orderBy}${max ? ` limit ${max}` : ''}`
        return { data: (await db.query(sql, args)).rows[0] ?? null, error: null }
      }
      return q
    },
    storage: { from(bucket) {
      assert.equal(bucket, 'invoice-pdfs')
      return {
        upload: async (path, bytes, options) => {
          assert.equal(options.contentType, 'application/pdf')
          assert.equal(options.upsert, false)
          storage.set(path, Buffer.from(bytes))
          return { error: null }
        },
        remove: async paths => { removed.push(...paths); paths.forEach(p => storage.delete(p)); return { error: null } },
        download: async path => storage.has(path) ? { data: new Blob([storage.get(path)]), error: null } : { data: null, error: { message: 'missing' } },
      }
    } },
  }
}

function mocks({ userId = 'owner', plan = 'pro', failRpc = false, limited = false } = {}) {
  const client = makeClient({ failRpc })
  return {
    '@clerk/nextjs/server': { auth: async () => ({ userId }) },
    'next/server': { NextResponse: { json: (value, init) => Response.json(value, init) } },
    '@/lib/supabase': { createServiceClient: () => client },
    '@/lib/ensureUser': { ensureUser: async () => {} },
    '@/lib/plan': { getUserPlan: async () => plan, isPaid: value => ['start', 'pro'].includes(value), FREE_CLIENT_LIMIT: 5 },
    '@/lib/rateLimit': { checkRateLimit: async () => !limited },
    '@/lib/apiLocale': { apiT: async () => key => key },
    '@/lib/runtime-log': runtimeLog,
    '@/lib/import/pdf-text': pdfText, '@/lib/import/pdf-invoice': pdfInvoice, '@/lib/import/pdf-sanitize': pdfSanitize,
    '@/lib/import/pdf-server': pdfServer, '@/lib/import/parse-utils': parseUtils,
  }
}
const readRoute = options => compile('src/app/api/import/pdf/route.ts', mocks(options)).POST
const saveRoute = options => compile('src/app/api/import/pdf/save/route.ts', mocks(options)).POST
const checkRoute = options => compile('src/app/api/import/pdf/check/route.ts', mocks(options)).POST
const originalRoute = options => compile('src/app/api/invoices/[id]/original/route.ts', mocks(options)).GET

const confirmed = (patch = {}) => ({
  invoice_number: '2026000042', issue_date: '2026-11-03', due_date: '2026-11-17', client_name: 'Modřínová lahůdka s.r.o.',
  client_ico: '24681351', client_dic: 'CZ24681351', variable_symbol: '2026000042', currency: 'CZK', total: 12100, subtotal: 10000, vat_amount: 2100, ...patch,
})
function saveRequest({ bytes = fixture('idoklad-style'), type = 'application/pdf', name = 'faktura iDoklad č. 42.pdf', data = confirmed(), status = 'paid', createClient = false } = {}) {
  const form = new FormData()
  form.append('file', new File([bytes], name, { type }))
  form.append('data', JSON.stringify(data))
  form.append('status', status)
  if (createClient) form.append('createClient', '1')
  return new Request('https://fakturo.test/api/import/pdf/save', { method: 'POST', body: form })
}
const readRequest = (bytes, type = 'application/pdf') => {
  const form = new FormData()
  form.append('file', new File([bytes], 'x.pdf', { type }))
  return new Request('https://fakturo.test/api/import/pdf', { method: 'POST', body: form })
}

test('Čtení PDF vrátí návrh údajů a nic neukládá; IČO uživatele z profilu pomůže rozlišit odběratele', async () => {
  const response = await readRoute()(readRequest(fixture('fakturoid-style')))
  assert.equal(response.status, 200)
  const body = await response.json()
  assert.equal(body.hasText, true)
  assert.equal(body.fields.invoice_number, 'FV-2026-0017')
  assert.equal(body.fields.client_name, 'Studio Kamínek, s.r.o.')
  assert.equal(body.fields.client_ico, '31415920')
  assert.equal(body.duplicate, null)
  assert.equal(body.clientMatch, null)
  assert.equal(storage.size, 0)
  assert.equal((await one('select count(*)::int as n from invoices')).n, 0)
})

test('Naskenované PDF bez textu se přečte jako prázdné, bez vymyšlených údajů', async () => {
  const body = await (await readRoute()(readRequest(fixture('scanned')))).json()
  assert.deepEqual({ hasText: body.hasText, fields: body.fields }, { hasText: false, fields: {} })
})

test('Uložení: faktura s import_source, původní PDF v soukromém úložišti pod ID vlastníka, jedna souhrnná položka, řada se nemění', async () => {
  const response = await saveRoute()(saveRequest())
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { imported: 1, duplicates: 0, invalid: 0, clientsCreated: 0, clientsSkippedByLimit: 0 })
  const row = await one('select * from invoices')
  assert.equal(row.import_source, 'pdf')
  assert.equal(row.invoice_number, '2026000042')
  assert.equal(row.status, 'paid')
  assert.equal(row.user_id, 'owner')
  assert.equal(row.client_ico, '24681351')
  assert.equal(row.import_file_name, 'faktura iDoklad č. 42.pdf')
  assert.match(row.import_file_path, /^owner\/[0-9a-f-]{36}\.pdf$/)
  assert.deepEqual(Buffer.from(storage.get(row.import_file_path)), fixture('idoklad-style'))
  assert.deepEqual([row.subtotal, row.vat_amount, row.total, row.vat_payer, row.duzp], ['10000.00', '2100.00', '12100.00', true, null])
  const items = (await db.query('select description, unit_price::text, vat_rate::text from invoice_items')).rows
  assert.deepEqual(items, [{ description: 'pdfItemDescription', unit_price: '10000.00', vat_rate: '21.00' }])
  // Klient se bez potvrzení nezakládá
  assert.equal((await one('select count(*)::int as n from clients')).n, 0)
})

test('Bez rozpisu DPH se uloží jen celek a faktura se nevydává za plátcovskou', async () => {
  await saveRoute()(saveRequest({ data: confirmed({ subtotal: undefined, vat_amount: undefined, total: 4840, invoice_number: 'FV-1' }) }))
  assert.deepEqual(await one('select subtotal::text, vat_amount::text, total::text, vat_payer from invoices'), { subtotal: '4840.00', vat_amount: '0.00', total: '4840.00', vat_payer: false })
  // Rozpis, který nesedí s celkem, se zahodí
  await saveRoute()(saveRequest({ data: confirmed({ invoice_number: 'FV-2', total: 500, subtotal: 100, vat_amount: 5 }) }))
  assert.deepEqual(await one("select subtotal::text, vat_amount::text from invoices where invoice_number='FV-2'"), { subtotal: '500.00', vat_amount: '0.00' })
})

test('Nový klient se založí až po potvrzení, existující podle IČO se nezdvojí', async () => {
  await saveRoute()(saveRequest({ createClient: true }))
  assert.equal((await one("select count(*)::int as n from clients where ico='24681351'")).n, 1)
  const again = await (await saveRoute()(saveRequest({ createClient: true, data: confirmed({ invoice_number: '2026000043' }) }))).json()
  assert.equal(again.clientsCreated, 0)
  assert.equal((await one('select count(*)::int as n from clients')).n, 1)
})

test('Free plán: strop klientů platí i pro klienta z PDF', async () => {
  for (let i = 0; i < 5; i++) await db.query("insert into clients(user_id,name,ico) values('owner',$1,$2)", [`Klient ${i}`, `1000000${i}`])
  const body = await (await saveRoute({ plan: 'free' })(saveRequest({ createClient: true }))).json()
  assert.equal(body.imported, 1)
  assert.equal(body.clientsSkippedByLimit, 1)
  assert.equal((await one('select count(*)::int as n from clients')).n, 5)
})

test('Duplicita: stejné číslo se nepřepíše, nahraný soubor se smaže a čtení ji ohlásí', async () => {
  await saveRoute()(saveRequest())
  assert.equal(storage.size, 1)
  const second = await saveRoute()(saveRequest({ data: confirmed({ total: 999, subtotal: undefined, vat_amount: undefined }) }))
  assert.deepEqual(await second.json(), { imported: 0, duplicates: 1, invalid: 0, clientsCreated: 0, clientsSkippedByLimit: 0 })
  assert.equal(storage.size, 1)
  assert.equal(removed.length, 1)
  assert.equal((await one('select count(*)::int as n from invoices')).n, 1)
  assert.equal((await one('select total::text from invoices')).total, '12100.00')

  const same = await (await checkRoute()(new Request('https://fakturo.test/api/import/pdf/check', { method: 'POST', body: JSON.stringify({ invoice_number: '2026000042', client_ico: '24681351' }) }))).json()
  assert.equal(same.duplicate, 'same')
  const other = await (await checkRoute()(new Request('https://fakturo.test/api/import/pdf/check', { method: 'POST', body: JSON.stringify({ invoice_number: '2026000042', client_ico: '99999999' }) }))).json()
  assert.equal(other.duplicate, 'number')
  const none = await (await checkRoute()(new Request('https://fakturo.test/api/import/pdf/check', { method: 'POST', body: JSON.stringify({ invoice_number: 'JINE', client_ico: '24681351' }) }))).json()
  assert.equal(none.duplicate, null)
})

test('Čtení nabídne existujícího klienta podle IČO, ale jen z adresáře přihlášeného uživatele', async () => {
  await db.query("insert into clients(user_id,name,ico,dic) values ('owner','Modřínová lahůdka','24681351','CZ24681351'),('other','Cizí klient','24681351',null)")
  const own = await (await readRoute()(readRequest(fixture('idoklad-style')))).json()
  assert.equal(own.clientMatch.name, 'Modřínová lahůdka')
  const foreign = await (await readRoute({ userId: 'nobody' })(readRequest(fixture('idoklad-style')))).json()
  assert.equal(foreign.clientMatch, null)
})

test('Ověření na serveru: jiný typ, falešné PDF, velký soubor, chybějící údaje a nepřihlášený uživatel', async () => {
  const empty = async (request, status, route = saveRoute()) => {
    const response = await route(request)
    assert.equal(response.status, status)
    assert.equal(storage.size, 0)
    assert.equal((await one('select count(*)::int as n from invoices')).n, 0)
  }
  await empty(saveRequest({ type: 'image/png' }), 400)
  await empty(saveRequest({ bytes: Buffer.from('<html>tohle není PDF</html>') }), 400)
  await empty(saveRequest({ bytes: Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(4 * 1024 * 1024)]) }), 413)
  await empty(saveRequest({ data: confirmed({ client_name: '' }) }), 400)
  await empty(saveRequest({ data: confirmed({ due_date: '' }) }), 400)
  await empty(saveRequest({ data: confirmed({ currency: 'koruny' }) }), 400)
  await empty(saveRequest(), 401, saveRoute({ userId: null }))
  await empty(saveRequest(), 429, saveRoute({ limited: true }))
  assert.equal((await readRoute()(readRequest(Buffer.from('nic'), 'text/plain'))).status, 400)
  assert.equal((await readRoute()(readRequest(Buffer.from('<html>%PDF-</html>'.slice(0, 5)), 'application/pdf'))).status, 400)
  assert.equal((await readRoute({ userId: null })(readRequest(fixture('idoklad-style')))).status, 401)
})

test('Selhání databáze nenechá v úložišti osiřelý soubor ani částečnou fakturu', async () => {
  const failed = await saveRoute({ failRpc: true })(saveRequest())
  assert.equal(failed.status, 500)
  assert.equal(storage.size, 0)
  assert.equal(removed.length, 1)
  // Chyba až při zápisu položky vrátí zpět celou transakci včetně hlavičky faktury
  await db.exec("create function public.reject_pdf_item() returns trigger language plpgsql as $$ begin raise exception 'Fixture item failure'; end; $$; create trigger reject_pdf_item before insert on public.invoice_items for each row execute function public.reject_pdf_item()")
  try {
    const rolledBack = await saveRoute()(saveRequest())
    assert.equal(rolledBack.status, 500)
    assert.equal(storage.size, 0)
    for (const table of ['invoices', 'invoice_items', 'clients']) assert.equal((await one(`select count(*)::int as n from ${table}`)).n, 0, table)
  } finally { await db.exec('drop trigger reject_pdf_item on public.invoice_items; drop function public.reject_pdf_item()') }
  assert.equal((await saveRoute()(saveRequest())).status, 200)
})

test('Stažení originálu: jen vlastník, přímo ze serveru, bez veřejné ani podepsané adresy', async () => {
  await saveRoute()(saveRequest())
  const { id, import_file_path } = await one('select id, import_file_path from invoices')
  const request = new Request(`https://fakturo.test/api/invoices/${id}/original`)
  const ok = await originalRoute()(request, { params: Promise.resolve({ id }) })
  assert.equal(ok.status, 200)
  assert.equal(ok.headers.get('content-type'), 'application/pdf')
  assert.match(ok.headers.get('content-disposition'), /^attachment; filename="/)
  assert.equal(ok.headers.get('cache-control'), 'private, no-store')
  assert.equal(ok.headers.get('x-content-type-options'), 'nosniff')
  assert.equal(ok.headers.get('location'), null)
  assert.deepEqual(Buffer.from(await ok.arrayBuffer()), fixture('idoklad-style'))
  const stranger = await originalRoute({ userId: 'other' })(request, { params: Promise.resolve({ id }) })
  assert.equal(stranger.status, 404)
  assert.equal((await originalRoute({ userId: null })(request, { params: Promise.resolve({ id }) })).status, 401)
  // Cesta mimo složku vlastníka se nikdy nevydá
  await db.query("update invoices set import_file_path = 'other/x.pdf'")
  storage.set('other/x.pdf', Buffer.from('%PDF-1.4 cizi'))
  assert.equal((await originalRoute()(request, { params: Promise.resolve({ id }) })).status, 404)
  assert.ok(import_file_path.startsWith('owner/'))
})

test('Databáze: sloupce zdroje importu, soukromý bucket a funkce jen pro service role', async () => {
  assert.deepEqual(await one("select public, file_size_limit::int as size, allowed_mime_types from storage.buckets where id='invoice-pdfs'"),
    { public: false, size: 4194304, allowed_mime_types: ['application/pdf'] })
  // Neplatný zdroj importu a PDF bez souboru odmítne už databáze
  await assert.rejects(db.query("insert into invoices(user_id,invoice_number,sender_name,client_name,issue_date,due_date,import_source) values ('owner','X','a','b','2026-01-01','2026-01-02','xml')"), /check/)
  await assert.rejects(db.query("insert into invoices(user_id,invoice_number,sender_name,client_name,issue_date,due_date,import_source) values ('owner','X','a','b','2026-01-01','2026-01-02','pdf')"), /check/)
  // Soubor mimo složku uživatele funkce nepřijme
  await assert.rejects(db.query(`select import_pdf_invoice_atomic('owner', '{"invoice_number":"A","sender_name":"s","client_name":"c","issue_date":"2026-01-01","due_date":"2026-01-02"}'::jsonb,
    '[{"position":0,"description":"x","quantity":1,"unit":"ks","unit_price":1,"vat_rate":0}]'::jsonb, 'other/x.pdf', 'x.pdf')`), /Invalid PDF import/)
  for (const role of ['anon', 'authenticated']) {
    await db.exec(`set role ${role}`)
    try { await assert.rejects(db.query("select import_pdf_invoice_atomic('owner','{}','[]','owner/x.pdf','x')"), /permission denied/) }
    finally { await db.exec('reset role') }
  }
})

test('Číselná řada: každý dotaz na poslední číslo faktury ignoruje importované faktury', () => {
  const files = ['src/lib/invoiceLifecycle.ts', 'src/app/[locale]/(dashboard)/invoices/new/page.tsx', 'src/lib/assistant/task-dispatch.ts',
    'src/app/api/invoices/route.ts', 'src/app/api/invoices/[id]/route.ts', 'src/app/api/cron/recurring/route.ts']
  let queries = 0
  for (const file of files) {
    const source = fs.readFileSync(file, 'utf8')
    for (const match of source.matchAll(/select\('invoice_number'\)[\s\S]{0,260}?\.limit\(1\)/g)) {
      queries++
      assert.match(match[0], /\.is\('import_source', null\)/, `${file}: dotaz na poslední číslo musí vynechat importované faktury`)
    }
  }
  assert.equal(queries, 7)
})

test('Importovaná faktura se neodesílá e-mailem, nemá veřejný odkaz a její PDF je původní soubor', () => {
  const pdf = fs.readFileSync('src/app/api/pdf/[id]/route.ts', 'utf8')
  assert.match(pdf, /import_source === 'pdf'\) return originalPdfResponse/)
  assert.ok(pdf.indexOf("import_source === 'pdf'") < pdf.indexOf('renderPdfFromHtml(html)'))
  assert.match(fs.readFileSync('src/app/api/invoices/[id]/send/route.ts', 'utf8'), /import_source === 'pdf'\) return NextResponse\.json\(\{ error: t\('pdfImportedNoSend'\) \}, \{ status: 409 \}\)/)
  assert.match(fs.readFileSync('src/app/api/pdf/public/[token]/route.ts', 'utf8'), /invoice\.import_source\) return/)
  assert.match(fs.readFileSync('src/app/[locale]/f/[token]/page.tsx', 'utf8'), /data\.import_source\) notFound\(\)/)
})

test('Texty importu PDF jsou ve všech 10 jazycích a bez emoji', () => {
  const keys = Object.keys(JSON.parse(fs.readFileSync('src/i18n/messages/cs.json', 'utf8')).importPage).filter(k => k.startsWith('pdf'))
  assert.ok(keys.length >= 30)
  const apiKeys = ['pdfOnly', 'pdfTooLarge', 'pdfTooManyRequests', 'pdfReadFailed', 'pdfInvalidFields', 'pdfItemDescription', 'pdfImportedNoSend']
  for (const lang of ['cs', 'en', 'sk', 'de', 'pl', 'fr', 'es', 'it', 'nl', 'pt']) {
    const messages = JSON.parse(fs.readFileSync(`src/i18n/messages/${lang}.json`, 'utf8'))
    for (const key of keys) assert.ok(messages.importPage[key], `${lang}.importPage.${key}`)
    for (const key of apiKeys) assert.ok(messages.api[key], `${lang}.api.${key}`)
    assert.equal(messages.importPage.guide.idoklad.length, 4, lang)
    assert.doesNotMatch(JSON.stringify([...keys.map(k => messages.importPage[k]), ...apiKeys.map(k => messages.api[k])]), /\p{Extended_Pictographic}/u, lang)
  }
})
