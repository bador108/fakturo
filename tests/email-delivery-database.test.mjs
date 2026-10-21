import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { randomUUID } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'

let db
before(async () => {
  db = new PGlite()
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create table users(id text primary key,email text,plan text,stripe_customer_id text,stripe_subscription_id text);
    create table clients(id uuid primary key default gen_random_uuid(),user_id text,name text);
    create table invoices(id uuid primary key default gen_random_uuid(),user_id text not null references users(id),invoice_number text unique,status text not null,
      invoice_type text,sender_name text not null,client_name text not null,client_email text,created_at timestamptz default now());
    create table invoice_items(id uuid primary key default gen_random_uuid(),invoice_id uuid references invoices(id) on delete cascade,position integer,
      description text not null,quantity numeric not null,unit text not null,unit_price numeric not null,vat_rate numeric);
    create table recurring_invoices(id uuid primary key default gen_random_uuid(),user_id text references users(id),is_active boolean default true,next_date date,updated_at timestamptz default now());
    create table invoice_reminders(id uuid primary key default gen_random_uuid(),invoice_id uuid references invoices(id),days_offset integer,unique(invoice_id,days_offset));
    create table notifications(id uuid primary key default gen_random_uuid(),user_id text references users(id),type text,title text,message text,invoice_id uuid references invoices(id));
    insert into users values('owner','owner@example.test','pro','cus_fixture',null);
    grant usage on schema public to anon,authenticated,service_role;
    grant all on all tables in schema public to service_role;
    -- pg_net and pg_cron are optional native extensions unavailable in WASM.
    -- These stubs only capture their exact SQL call contract; no HTTP is sent.
    create schema net;
    create table net.requests(id bigserial primary key,url text,headers jsonb,body jsonb,timeout_milliseconds integer);
    create function net.http_post(url text,headers jsonb,body jsonb,timeout_milliseconds integer) returns bigint language sql as $$
      insert into net.requests(url,headers,body,timeout_milliseconds) values($1,$2,$3,$4) returning id;
    $$;
    create schema cron;
    create table cron.job(jobid bigserial primary key,jobname text unique,schedule text,command text,active boolean default true);
    create function cron.schedule(jobname text,schedule text,command text) returns bigint language sql as $$
      insert into cron.job(jobname,schedule,command) values($1,$2,$3) on conflict(jobname) do update set schedule=excluded.schedule,command=excluded.command returning jobid;
    $$;
  `)
  for (const file of ['migration17_atomic_invoices.sql','migration18_payments_delivery.sql','migration21_invoice_email_delivery.sql']) await db.exec(fs.readFileSync(`supabase/${file}`, 'utf8'))
})
after(async () => { await db?.close() })
async function one(sql, args = []) { return (await db.query(sql, args)).rows[0] }
async function generate(label = randomUUID(), badItems = false) {
  const template = await one("insert into recurring_invoices(user_id,next_date) values('owner','2026-10-21') returning *")
  const header = { invoice_number: label, status: 'sent', sender_name: 'Sender', client_name: 'Client', client_email: 'client@example.test' }
  const items = [{ position: 0, description: badItems ? null : 'Work', quantity: 1, unit: 'h', unit_price: 100, vat_rate: 21 }]
  const args = ['owner',template.id,'2026-10-21','2026-11-21',JSON.stringify(header),JSON.stringify(items),template.updated_at]
  return { template, args, query: 'select generate_recurring_invoice_atomic($1,$2,$3,$4,$5::jsonb,$6::jsonb,$7) as invoice' }
}
const payload = { from: 'Fakturo <info@fakturo.online>', to: 'client@example.test', subject: 'Fixture invoice', html: '<p>Fixture</p>', attachments: [{ filename: 'fixture.pdf', content: 'JVBERi0xLjQ=' }] }

test('recurring invoice, items, next date and initial email enqueue commit exactly once', async () => {
  const fixture = await generate('with-outbox')
  const [first, duplicate] = await Promise.all([one(fixture.query,fixture.args),one(fixture.query,fixture.args)])
  assert(first.invoice.id); assert.equal(duplicate.invoice,null)
  const job = await one('select * from invoice_email_outbox where invoice_id=$1',[first.invoice.id])
  assert.equal(job.recipient,'client@example.test'); assert.equal(job.status,'pending'); assert.equal(job.payload,null)
  assert.equal((await one('select count(*)::int as n from invoice_items where invoice_id=$1',[first.invoice.id])).n,1)
  assert.equal((await one('select next_date::text as date from recurring_invoices where id=$1',[fixture.template.id])).date,'2026-11-21')
})

test('line item failure rolls back the invoice, outbox request and schedule together', async () => {
  const fixture = await generate('failed-with-outbox',true)
  await assert.rejects(one(fixture.query,fixture.args),/not-null/)
  assert.equal((await one("select count(*)::int as n from invoices where invoice_number='failed-with-outbox'")).n,0)
  assert.equal((await one('select next_date::text as date from recurring_invoices where id=$1',[fixture.template.id])).date,'2026-10-21')
})

test('email claims serialize preparation and freeze base64 PDF payload before the first provider attempt', async () => {
  const fixture = await generate('email-freeze'), invoice = (await one(fixture.query,fixture.args)).invoice
  const job = await one('select * from invoice_email_outbox where invoice_id=$1',[invoice.id]), token = randomUUID()
  assert((await one('select claim_invoice_email($1,$2) as value',[job.id,token])).value)
  assert.equal((await one('select claim_invoice_email($1,$2) as value',[job.id,randomUUID()])).value,null)
  await assert.rejects(one('select prepare_invoice_email($1,$2,$3::jsonb)',[job.id,token,JSON.stringify({...payload,to:'other@example.test'})]),/Invalid email payload/)
  assert.deepEqual((await one('select prepare_invoice_email($1,$2,$3::jsonb) as value',[job.id,token,JSON.stringify(payload)])).value,payload)
  assert.deepEqual((await one('select prepare_invoice_email($1,$2,$3::jsonb) as value',[job.id,token,JSON.stringify({...payload,html:'Different'})])).value,payload)
  assert.equal((await one('select first_attempt_at from invoice_email_outbox where id=$1',[job.id])).first_attempt_at,null)
  assert.deepEqual((await one('select begin_invoice_email_delivery($1,$2) as value',[job.id,token])).value,payload)
  const firstAttempt = (await one('select first_attempt_at from invoice_email_outbox where id=$1',[job.id])).first_attempt_at
  assert(firstAttempt)
  await db.query("select finish_invoice_email($1,$2,'retry',null)",[job.id,token])
  await db.query("update invoice_email_outbox set next_attempt_at=now()-interval '1 second' where id=$1",[job.id])
  const token2 = randomUUID()
  assert((await one('select claim_invoice_email($1,$2) as value',[job.id,token2])).value)
  assert.deepEqual((await one('select begin_invoice_email_delivery($1,$2) as value',[job.id,token2])).value,payload)
  assert.equal(new Date((await one('select first_attempt_at from invoice_email_outbox where id=$1',[job.id])).first_attempt_at).toISOString(),new Date(firstAttempt).toISOString())
  await db.query("select finish_invoice_email($1,$2,'sent','email_fixture')",[job.id,token2])
  assert.equal((await one('select status from invoice_email_outbox where id=$1',[job.id])).status,'sent')
})

test('ambiguous delivery after 23h stops rather than minting a new provider key', async () => {
  const fixture = await generate('email-expired'), invoice = (await one(fixture.query,fixture.args)).invoice
  const job = await one("update invoice_email_outbox set first_attempt_at=now()-interval '24 hours' where invoice_id=$1 returning id",[invoice.id])
  assert.equal((await one('select claim_invoice_email($1,$2) as value',[job.id,randomUUID()])).value,null)
  assert.equal((await one('select status from invoice_email_outbox where id=$1',[job.id])).status,'uncertain')
  const notice=await one('select * from notifications where invoice_id=$1',[invoice.id])
  assert.equal(notice.user_id,'owner');assert.match(notice.title,/review/)
  await db.query("update invoice_email_outbox set status='uncertain' where id=$1",[job.id])
  assert.equal((await one('select count(*)::int as n from notifications where invoice_id=$1',[invoice.id])).n,1)
})

test('the database scheduler emits one-use short-lived credentials, claims reject replay and expiry', async () => {
  assert((await one('select dispatch_email_delivery() as id')).id)
  const request = await one('select * from net.requests order by id desc limit 1')
  assert.equal(request.url,'https://fakturo.online/api/cron/email-delivery')
  const token = request.headers['x-fakturo-delivery-token']
  assert.match(token,/^[a-f0-9]{64}$/)
  assert.equal((await one('select count(*)::int as n from email_delivery_invocations where token_hash=$1',[token])).n,0)
  assert.equal((await one('select claim_email_delivery_invocation($1) as ok',[token])).ok,true)
  assert.equal((await one('select claim_email_delivery_invocation($1) as ok',[token])).ok,false)
  await one('select dispatch_email_delivery() as id')
  const second = (await one('select headers from net.requests order by id desc limit 1')).headers['x-fakturo-delivery-token']
  await db.query("update email_delivery_invocations set expires_at=now()-interval '1 second' where claimed_at is null")
  assert.equal((await one('select claim_email_delivery_invocation($1) as ok',[second])).ok,false)
})

test('the ten-minute schedule is repeatable and contains no reusable secret; public roles cannot dispatch or claim jobs', async () => {
  const source = fs.readFileSync('supabase/schedules/email-delivery.sql','utf8').replace(/^create extension.*$/gm,'')
  await db.exec(source); await db.exec(source)
  const jobs = (await db.query('select jobname,schedule,command from cron.job')).rows
  assert.deepEqual(jobs,[{ jobname:'fakturo-email-delivery',schedule:'*/10 * * * *',command:'select public.dispatch_email_delivery();' }])
  const overview=(await one('select email_delivery_overview() as value')).value
  assert.equal(overview.scheduled,true)
  assert(overview.pending>=1);assert(overview.uncertain>=1)
  assert(!JSON.stringify(overview).includes('client@example.test'))
  await db.exec('set role anon')
  try {
    await assert.rejects(db.query('select dispatch_email_delivery()'),/permission denied/)
    await assert.rejects(db.query('select claim_email_delivery_invocation($1)',['a'.repeat(64)]),/permission denied/)
    await assert.rejects(db.query('select * from invoice_email_outbox'),/permission denied/)
  } finally { await db.exec('reset role') }
})
