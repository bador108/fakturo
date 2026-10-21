-- Apply before deploying checkout/webhook/reminder changes. Service-role only.
-- No keys, invoice contents or external calls are part of this migration.
begin;
create table if not exists public.billing_checkout_attempts (
  user_id text primary key references public.users(id) on delete cascade,
  attempt_id uuid not null default gen_random_uuid(),
  parameters jsonb not null,
  stripe_session_id text,
  lease_token uuid,
  lease_until timestamptz,
  created_at timestamptz not null default now()
);
alter table public.billing_checkout_attempts enable row level security;
revoke all on public.billing_checkout_attempts from public, anon, authenticated;
grant all on public.billing_checkout_attempts to service_role;

create or replace function public.claim_billing_checkout(p_user_id text, p_parameters jsonb)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare a public.billing_checkout_attempts; customer_id text; token uuid := gen_random_uuid();
begin
  select stripe_customer_id into customer_id from public.users where id = p_user_id for update;
  if not found or customer_id is null or p_parameters->>'customer' is distinct from customer_id or p_parameters->>'mode' is distinct from 'subscription' then raise exception 'Invalid billing user'; end if;
  insert into public.billing_checkout_attempts(user_id, parameters) values(p_user_id, p_parameters) on conflict(user_id) do nothing;
  select * into a from public.billing_checkout_attempts where user_id = p_user_id for update;
  if a.lease_until > now() then return jsonb_build_object('status','busy'); end if;
  update public.billing_checkout_attempts set lease_token = token, lease_until = now() + interval '2 minutes' where user_id = p_user_id returning * into a;
  return to_jsonb(a) || jsonb_build_object('status','claimed');
end $$;

create or replace function public.rotate_billing_checkout(p_user_id text, p_lease_token uuid, p_parameters jsonb)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare a public.billing_checkout_attempts; customer_id text;
begin
  select stripe_customer_id into customer_id from public.users where id = p_user_id;
  if customer_id is null or p_parameters->>'customer' is distinct from customer_id or p_parameters->>'mode' is distinct from 'subscription' then raise exception 'Invalid billing user'; end if;
  update public.billing_checkout_attempts set attempt_id = gen_random_uuid(), parameters = p_parameters, stripe_session_id = null, created_at = now()
    where user_id = p_user_id and lease_token = p_lease_token and lease_until > now() returning * into a;
  if not found then raise exception 'Checkout lease expired'; end if;
  return to_jsonb(a);
end $$;

create or replace function public.release_billing_checkout(p_user_id text, p_lease_token uuid)
returns void language sql security definer set search_path = pg_catalog, public as $$
  update public.billing_checkout_attempts set lease_token = null, lease_until = null where user_id = p_user_id and lease_token = p_lease_token;
$$;

create table if not exists public.billing_webhook_state (
  user_id text primary key references public.users(id) on delete cascade,
  lease_token uuid,
  lease_until timestamptz
);
create table if not exists public.billing_webhook_events (
  event_id text primary key,
  user_id text not null references public.users(id) on delete cascade,
  handled_at timestamptz not null default now()
);
alter table public.billing_webhook_state enable row level security;
alter table public.billing_webhook_events enable row level security;
revoke all on public.billing_webhook_state, public.billing_webhook_events from public, anon, authenticated;
grant all on public.billing_webhook_state, public.billing_webhook_events to service_role;

create or replace function public.claim_billing_webhook(p_event_id text, p_customer_id text)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare u public.users; s public.billing_webhook_state; token uuid := gen_random_uuid();
begin
  if p_event_id is null or p_event_id !~ '^evt_[A-Za-z0-9]+$' then raise exception 'Invalid event'; end if;
  select * into u from public.users where stripe_customer_id = p_customer_id for update;
  if not found then return jsonb_build_object('status','unknown'); end if;
  if exists(select 1 from public.billing_webhook_events where event_id = p_event_id) then return jsonb_build_object('status','duplicate'); end if;
  insert into public.billing_webhook_state(user_id) values(u.id) on conflict(user_id) do nothing;
  select * into s from public.billing_webhook_state where user_id = u.id for update;
  if s.lease_until > now() then return jsonb_build_object('status','busy'); end if;
  update public.billing_webhook_state set lease_token = token, lease_until = now() + interval '2 minutes' where user_id = u.id;
  return jsonb_build_object('status','claimed','user_id',u.id,'email',u.email,'lease_token',token);
end $$;

create or replace function public.complete_billing_webhook(p_event_id text, p_customer_id text, p_lease_token uuid, p_plan text, p_subscription_id text)
returns boolean language plpgsql security definer set search_path = pg_catalog, public as $$
declare principal text; state public.billing_webhook_state;
begin
  if p_plan is null or p_plan not in ('free','start','pro') then raise exception 'Invalid plan'; end if;
  select id into principal from public.users where stripe_customer_id = p_customer_id for update;
  if not found then raise exception 'Unknown billing user'; end if;
  select * into state from public.billing_webhook_state where user_id = principal for update;
  if not found or state.lease_token is distinct from p_lease_token or p_lease_token is null or state.lease_until <= now() then raise exception 'Billing lease expired'; end if;
  update public.users set plan = p_plan, stripe_subscription_id = p_subscription_id where id = principal;
  insert into public.billing_webhook_events(event_id,user_id) values(p_event_id,principal);
  update public.billing_webhook_state set lease_token = null, lease_until = null where user_id = principal;
  return true;
end $$;

create or replace function public.release_billing_webhook(p_customer_id text, p_lease_token uuid)
returns void language sql security definer set search_path = pg_catalog, public as $$
  update public.billing_webhook_state set lease_token = null, lease_until = null
    where user_id in (select id from public.users where stripe_customer_id = p_customer_id) and lease_token = p_lease_token;
$$;

-- Frozen email payload + durable lease. History rows remain compatible with the
-- existing invoice timeline. Old history is checked inside the enqueue lock.
create table if not exists public.invoice_reminder_outbox (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  days_offset integer not null,
  payload jsonb not null,
  status text not null default 'pending' check(status in ('pending','sending','sent','uncertain','cancelled')),
  created_at timestamptz not null default now(),
  first_attempt_at timestamptz,
  next_attempt_at timestamptz not null default now(),
  lease_token uuid,
  lease_until timestamptz,
  attempts integer not null default 0,
  provider_id text,
  sent_at timestamptz,
  unique(invoice_id,days_offset)
);
create index if not exists invoice_reminder_outbox_pending_idx on public.invoice_reminder_outbox(status,next_attempt_at);
alter table public.invoice_reminder_outbox enable row level security;
revoke all on public.invoice_reminder_outbox from public, anon, authenticated;
grant all on public.invoice_reminder_outbox to service_role;

create or replace function public.enqueue_invoice_reminder(p_invoice_id uuid, p_days_offset integer, p_payload jsonb)
returns void language plpgsql security definer set search_path = pg_catalog, public as $$
begin
  perform 1 from public.invoices where id = p_invoice_id and status = 'sent' for update;
  if not found or exists(select 1 from public.invoice_reminders where invoice_id = p_invoice_id and days_offset = p_days_offset) then return; end if;
  if jsonb_typeof(p_payload) is distinct from 'object' or not(p_payload ? 'to' and p_payload ? 'subject' and p_payload ? 'html') then raise exception 'Invalid reminder payload'; end if;
  insert into public.invoice_reminder_outbox(invoice_id,days_offset,payload) values(p_invoice_id,p_days_offset,p_payload) on conflict(invoice_id,days_offset) do nothing;
end $$;

create or replace function public.claim_invoice_reminder(p_id uuid, p_lease_token uuid)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare job public.invoice_reminder_outbox;
begin
  select * into job from public.invoice_reminder_outbox where id = p_id for update;
  if not found or p_lease_token is null or job.status not in ('pending','sending') or job.next_attempt_at > now() or job.lease_until > now() then return null; end if;
  if not exists(select 1 from public.invoices where id = job.invoice_id and status = 'sent') then
    update public.invoice_reminder_outbox set status = 'cancelled', lease_token = null, lease_until = null where id = p_id;
    return null;
  end if;
  if exists(select 1 from public.invoice_reminders where invoice_id = job.invoice_id and days_offset = job.days_offset) then
    update public.invoice_reminder_outbox set status = 'sent', lease_token = null, lease_until = null where id = p_id;
    return null;
  end if;
  -- Resend retains idempotency keys for 24h. Keep a margin; an ambiguous
  -- older delivery must be reconciled manually, never blindly sent again.
  if job.first_attempt_at < now() - interval '23 hours' then
    update public.invoice_reminder_outbox set status = 'uncertain', lease_token = null, lease_until = null where id = p_id;
    return null;
  end if;
  update public.invoice_reminder_outbox set status = 'sending', first_attempt_at = coalesce(first_attempt_at,now()), lease_token = p_lease_token,
    lease_until = now() + interval '5 minutes', attempts = attempts + 1 where id = p_id returning * into job;
  return to_jsonb(job) || jsonb_build_object('user_id',(select user_id from public.invoices where id = job.invoice_id));
end $$;

create or replace function public.finish_invoice_reminder(p_id uuid, p_lease_token uuid, p_outcome text, p_provider_id text default null)
returns boolean language plpgsql security definer set search_path = pg_catalog, public as $$
declare job public.invoice_reminder_outbox;
begin
  select * into job from public.invoice_reminder_outbox where id = p_id for update;
  if not found or job.lease_token is distinct from p_lease_token or p_lease_token is null then raise exception 'Reminder lease lost'; end if;
  if p_outcome = 'sent' then
    insert into public.invoice_reminders(invoice_id,days_offset) values(job.invoice_id,job.days_offset) on conflict(invoice_id,days_offset) do nothing;
    update public.invoice_reminder_outbox set status = 'sent', provider_id = p_provider_id, sent_at = now(), lease_token = null, lease_until = null where id = p_id;
  elsif p_outcome = 'retry' then
    update public.invoice_reminder_outbox set status = 'pending', next_attempt_at = now() + interval '5 minutes', lease_token = null, lease_until = null where id = p_id;
  elsif p_outcome = 'cancelled' then
    update public.invoice_reminder_outbox set status = 'cancelled', lease_token = null, lease_until = null where id = p_id;
  else raise exception 'Invalid reminder outcome'; end if;
  return true;
end $$;

revoke all on function public.claim_billing_checkout(text,jsonb), public.rotate_billing_checkout(text,uuid,jsonb), public.release_billing_checkout(text,uuid), public.claim_billing_webhook(text,text), public.complete_billing_webhook(text,text,uuid,text,text), public.release_billing_webhook(text,uuid), public.enqueue_invoice_reminder(uuid,integer,jsonb), public.claim_invoice_reminder(uuid,uuid), public.finish_invoice_reminder(uuid,uuid,text,text) from public, anon, authenticated;
grant execute on function public.claim_billing_checkout(text,jsonb), public.rotate_billing_checkout(text,uuid,jsonb), public.release_billing_checkout(text,uuid), public.claim_billing_webhook(text,text), public.complete_billing_webhook(text,text,uuid,text,text), public.release_billing_webhook(text,uuid), public.enqueue_invoice_reminder(uuid,integer,jsonb), public.claim_invoice_reminder(uuid,uuid), public.finish_invoice_reminder(uuid,uuid,text,text) to service_role;

commit;
