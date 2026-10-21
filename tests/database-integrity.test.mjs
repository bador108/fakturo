import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { randomUUID } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'

// Real PostgreSQL (WASM), no provider keys or production records. The fixture
// represents existing columns used by the additive migrations, not a SQL mock.
let db
before(async () => {
  db = new PGlite()
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create table public.users(id text primary key, email text unique, plan text default 'free', stripe_customer_id text unique, stripe_subscription_id text);
    create table public.clients(id uuid primary key default gen_random_uuid(), user_id text references users(id), name text);
    create table public.invoices(id uuid primary key default gen_random_uuid(), user_id text not null references users(id),
      invoice_number text not null, status text not null default 'draft', invoice_type text default 'faktura',
      sender_name text not null, client_name text not null, notes text, total numeric default 0,
      related_invoice_id uuid references invoices(id), related_invoice_number text,
      created_at timestamptz default now(), updated_at timestamptz default now(), unique(user_id,invoice_number));
    create table public.invoice_items(id uuid primary key default gen_random_uuid(), invoice_id uuid references invoices(id) on delete cascade,
      position integer, description text not null, quantity numeric not null, unit text not null, unit_price numeric not null, vat_rate numeric);
    create table public.recurring_invoices(id uuid primary key default gen_random_uuid(), user_id text references users(id),
      is_active boolean default true, next_date date not null, updated_at timestamptz default now());
    create table public.invoice_reminders(id uuid primary key default gen_random_uuid(), invoice_id uuid references invoices(id), days_offset integer, unique(invoice_id,days_offset));
    insert into users(id,email,stripe_customer_id) values ('owner','owner@example.test','cus_owner'),('other','other@example.test','cus_other');
    grant usage on schema public to anon,authenticated,service_role;
    grant all on all tables in schema public to anon,authenticated,service_role;
  `)
  for (const file of ['migration17_atomic_invoices.sql', 'migration18_payments_delivery.sql', 'migration19_invoice_corrections.sql']) await db.exec(fs.readFileSync(`supabase/${file}`, 'utf8'))
})
after(async () => { await db?.close() })
async function one(sql, args = []) { return (await db.query(sql, args)).rows[0] }
async function save(number, items = [{ position: 0, description: 'Original', quantity: 1, unit: 'h', unit_price: 50, vat_rate: 21 }], id = null, user = 'owner', patch = {}) {
  return (await one('select public.save_invoice_atomic($1,$2::jsonb,$3::jsonb,$4::uuid) as value', [user, JSON.stringify({ invoice_number: number, sender_name: 'Sender', client_name: 'Client', ...patch }), JSON.stringify(items), id])).value
}

test('Invoice creation rolls back its header when an item fails', async () => {
  await assert.rejects(save('bad-create', [{ description: null, quantity: 1, unit: 'h', unit_price: 1 }]))
  assert.equal((await one("select count(*)::int as n from invoices where invoice_number='bad-create'")).n, 0)
})
test('Failed item replacement preserves the old header and every item', async () => {
  const inv = await save('rollback', undefined, null, 'owner', { notes: 'Before' })
  await assert.rejects(save('changed', [{ description: null, quantity: 1, unit: 'h', unit_price: 1 }], inv.id, 'owner', { notes: 'After' }))
  assert.deepEqual(await one('select invoice_number,notes from invoices where id=$1', [inv.id]), { invoice_number: 'rollback', notes: 'Before' })
  assert.equal((await one('select description from invoice_items where invoice_id=$1', [inv.id])).description, 'Original')
})
test('Atomic writes verify ownership and lock issued documents again inside the transaction', async () => {
  const inv = await save('owned')
  await assert.rejects(save('stolen', [], inv.id, 'other'), /not found/)
  await db.query("update invoices set status='sent' where id=$1", [inv.id])
  await assert.rejects(save('edited', [], inv.id), /locked/)
  assert.equal((await one('select user_id from invoices where id=$1', [inv.id])).user_id, 'owner')
})
test('Private functions and client rows cannot be accessed through the anonymous role', async () => {
  await db.exec('set role anon')
  try {
    await assert.rejects(db.query('select public.save_invoice_atomic($1,$2,$3)', ['owner', '{}', '[]']), /permission denied/)
    await assert.rejects(db.query('select * from clients'), /permission denied/)
  } finally { await db.exec('reset role') }
})
test('Deletion preserves items when a related invoice prevents deleting the header', async () => {
  const inv = await save('delete-protected')
  await save('delete-reference',[],null,'owner',{related_invoice_id:inv.id})
  await assert.rejects(db.query('select delete_invoice_atomic($1,$2)',['owner',inv.id]),/foreign key/)
  assert.equal((await one('select count(*)::int as n from invoice_items where invoice_id=$1',[inv.id])).n,1)
  await db.query("update invoices set status='sent' where id=$1",[inv.id])
  await assert.rejects(db.query('select delete_invoice_atomic($1,$2)',['owner',inv.id]),/locked/)
})
test('Client RLS restricts authenticated users to their own rows and owner transfers fail', async () => {
  await db.exec("insert into clients(user_id,name) values('owner','Own'),('other','Other'); set role authenticated; set request.jwt.claims = '{\"sub\":\"owner\"}'")
  try {
    assert.deepEqual((await db.query('select name from clients')).rows, [{ name: 'Own' }])
    await assert.rejects(db.query("update clients set user_id='other' where user_id='owner'"), /row-level security/)
  } finally { await db.exec('reset role') }
})
test('One recurring occurrence commits once; stale edits and duplicate cron runs skip it', async () => {
  const template = await one("insert into recurring_invoices(user_id,next_date) values('owner','2026-01-31') returning *")
  const header = JSON.stringify({ invoice_number: 'recurring-once', sender_name: 'Sender', client_name: 'Client', status: 'sent' })
  const args = ['owner', template.id, '2026-01-31', '2026-02-28', header, '[]', template.updated_at]
  const query = 'select generate_recurring_invoice_atomic($1,$2,$3,$4,$5::jsonb,$6::jsonb,$7) as value'
  const [first, duplicate] = await Promise.all([one(query,args), one(query,args)])
  assert(first.value?.id); assert.equal(duplicate.value, null)
  assert.equal((await one("select count(*)::int as n from invoices where invoice_number='recurring-once'")).n, 1)
  assert.equal((await one('select recurrence_anchor_date::text as d from recurring_invoices where id=$1',[template.id])).d, '2026-01-31')
  const changed = await one("insert into recurring_invoices(user_id,next_date) values('owner','2026-03-01') returning *")
  args[1] = changed.id; args[2] = '2026-03-01'; args[3] = '2026-04-01'; args[6] = '2000-01-01T00:00:00Z'
  assert.equal((await one(query,args)).value, null)
})
test('Public request quotas admit exactly the limit and expire the fixed window', async () => {
  const key = 'a'.repeat(64), consume = () => one('select consume_public_rate_limit($1,$2,3,60) as allowed', ['pdf',key])
  assert.deepEqual((await Promise.all(Array.from({length:6},consume))).map(r=>r.allowed), [true,true,true,false,false,false])
  await db.query("update public_rate_limits set window_start=now()-interval '2 minutes' where key_hash=$1",[key])
  assert.equal((await consume()).allowed,true)
})
test('Storno creation and cancellation roll back together and a second cancellation is rejected', async () => {
  const inv = await save('storno-original', [], null, 'owner', {status:'sent'})
  const query='select create_invoice_correction_atomic($1,$2,$3::jsonb,$4::jsonb,true) as value'
  const args=['owner',inv.id,JSON.stringify({invoice_number:'storno-credit',sender_name:'Sender',client_name:'Client'}),JSON.stringify([{description:null,quantity:-1,unit:'h',unit_price:50}])]
  await assert.rejects(one(query,args))
  assert.equal((await one('select status from invoices where id=$1',[inv.id])).status,'sent')
  args[3]='[]'
  assert((await one(query,args)).value?.id)
  assert.equal((await one('select status from invoices where id=$1',[inv.id])).status,'cancelled')
  await assert.rejects(one(query,args),/not allowed/)
  assert.equal((await one('select count(*)::int as n from invoices where related_invoice_id=$1',[inv.id])).n,1)
})
test('Billing claims serialize checkouts and webhook state commits with its replay marker', async () => {
  const parameters = JSON.stringify({ customer: 'cus_owner', mode: 'subscription' })
  const claim = (await one('select claim_billing_checkout($1,$2::jsonb) as value',['owner',parameters])).value
  assert.equal(claim.status,'claimed')
  assert.equal((await one('select claim_billing_checkout($1,$2::jsonb) as value',['owner',parameters])).value.status,'busy')
  await db.query('select release_billing_checkout($1,$2)',['owner',claim.lease_token])
  const webhook = (await one("select claim_billing_webhook('evt_test','cus_owner') as value")).value
  assert.equal(webhook.status,'claimed')
  await assert.rejects(db.query("select complete_billing_webhook('evt_test','cus_owner',$1,'pro','sub_test')",[randomUUID()]),/expired/)
  assert.equal((await one("select plan from users where id='owner'")).plan,'free')
  await db.query("select complete_billing_webhook('evt_test','cus_owner',$1,'pro','sub_test')",[webhook.lease_token])
  assert.equal((await one("select claim_billing_webhook('evt_test','cus_owner') as value")).value.status,'duplicate')
  assert.equal((await one("select plan from users where id='owner'")).plan,'pro')
})
test('Reminder outbox freezes the payload, excludes duplicate sends, and refuses an expired retry', async () => {
  const inv = await save('reminder', [], null, 'owner', {status:'sent'})
  const enqueue = payload => db.query('select enqueue_invoice_reminder($1,3,$2::jsonb)', [inv.id,JSON.stringify(payload)])
  const payload = {to:'test@example.test',subject:'First',html:'Original'}
  await enqueue(payload); await enqueue({...payload,html:'Changed'})
  const outbox = await one('select * from invoice_reminder_outbox where invoice_id=$1',[inv.id])
  assert.deepEqual(outbox.payload,payload)
  const token = randomUUID()
  assert((await one('select claim_invoice_reminder($1,$2) as value',[outbox.id,token])).value)
  assert.equal((await one('select claim_invoice_reminder($1,$2) as value',[outbox.id,randomUUID()])).value,null)
  await db.query('select finish_invoice_reminder($1,$2,\'sent\',\'provider1\')',[outbox.id,token])
  assert.equal((await one('select count(*)::int as n from invoice_reminders where invoice_id=$1',[inv.id])).n,1)
  const inv2 = await save('reminder-expired',[],null,'owner',{status:'sent'})
  await db.query('select enqueue_invoice_reminder($1,3,$2::jsonb)',[inv2.id,JSON.stringify(payload)])
  const row = await one("update invoice_reminder_outbox set first_attempt_at=now()-interval '24 hours' where invoice_id=$1 returning id",[inv2.id])
  assert.equal((await one('select claim_invoice_reminder($1,$2) as value',[row.id,randomUUID()])).value,null)
  assert.equal((await one('select status from invoice_reminder_outbox where id=$1',[row.id])).status,'uncertain')
})
