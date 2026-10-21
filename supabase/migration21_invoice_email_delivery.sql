-- Apply after migration18. Schema only: the scheduler is enabled separately after
-- the protected worker route is deployed. No reusable HTTP credential is embedded.
begin;

create table if not exists public.invoice_email_outbox (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  user_id text not null references public.users(id) on delete cascade,
  recipient text not null,
  purpose text not null default 'recurring_initial' check(purpose = 'recurring_initial'),
  payload jsonb,
  status text not null default 'pending' check(status in ('pending','sending','sent','uncertain','failed','cancelled')),
  created_at timestamptz not null default now(),
  next_attempt_at timestamptz not null default now(),
  first_attempt_at timestamptz,
  lease_token uuid,
  lease_until timestamptz,
  attempts integer not null default 0,
  provider_attempts integer not null default 0,
  provider_id text,
  sent_at timestamptz,
  unique(invoice_id,purpose)
);
create index if not exists invoice_email_outbox_pending_idx on public.invoice_email_outbox(status,next_attempt_at);
alter table public.invoice_email_outbox enable row level security;
revoke all on public.invoice_email_outbox from public,anon,authenticated;
grant all on public.invoice_email_outbox to service_role;

alter table public.invoice_email_outbox add column if not exists problem_notified boolean not null default false;
alter table public.invoice_reminder_outbox add column if not exists problem_notified boolean not null default false;

-- Terminal/ambiguous delivery remains visible to the invoice owner, including
-- transitions made by a claim that returns no job to the application worker.
create or replace function public.notify_invoice_email_problem()
returns trigger language plpgsql security definer set search_path = pg_catalog,public as $$
declare principal text; number text; locale text; words jsonb; translations constant jsonb := '{
  "cs":["Odeslání e-mailu vyžaduje kontrolu","Zpráva k faktuře %s vyžaduje kontrolu. Obrať se na podporu; nejasné doručení automaticky neopakujeme."],
  "sk":["Odoslanie e-mailu vyžaduje kontrolu","Správa k faktúre %s vyžaduje kontrolu. Kontaktuj podporu; nejasné doručenie automaticky neopakujeme."],
  "en":["Email delivery needs review","The message for invoice %s needs review. Contact support; uncertain deliveries are not automatically resent."],
  "de":["E-Mail-Zustellung prüfen","Die Nachricht zur Rechnung %s muss geprüft werden. Kontaktiere den Support; unklare Zustellungen werden nicht automatisch wiederholt."],
  "fr":["Livraison de l’e-mail à vérifier","Le message de la facture %s doit être vérifié. Contacte le support ; une livraison incertaine n’est pas renvoyée automatiquement."],
  "es":["Revisar la entrega del correo","El mensaje de la factura %s necesita revisión. Contacta con soporte; los envíos inciertos no se repiten automáticamente."],
  "it":["Consegna email da verificare","Il messaggio della fattura %s richiede una verifica. Contatta l’assistenza; gli invii incerti non vengono ripetuti automaticamente."],
  "pl":["Dostarczenie e-maila wymaga sprawdzenia","Wiadomość dotycząca faktury %s wymaga sprawdzenia. Skontaktuj się ze wsparciem; niepewne wysyłki nie są automatycznie ponawiane."],
  "nl":["E-mailbezorging controleren","Het bericht voor factuur %s moet worden gecontroleerd. Neem contact op met ondersteuning; onzekere bezorgingen worden niet automatisch herhaald."],
  "pt":["Verificar a entrega do e-mail","A mensagem da fatura %s precisa de verificação. Contacta o suporte; entregas incertas não são repetidas automaticamente."
]}';
begin
  if new.status not in ('uncertain','failed') or new.problem_notified then return new; end if;
  select i.user_id,i.invoice_number,coalesce(to_jsonb(u)->>'locale','en') into principal,number,locale
    from public.invoices i join public.users u on u.id = i.user_id where i.id = new.invoice_id;
  if not found then return new; end if;
  words := coalesce(translations->locale,translations->'en');
  insert into public.notifications(user_id,type,title,message,invoice_id)
    values(principal,'system',words->>0,format(words->>1,number),new.invoice_id);
  new.problem_notified := true;
  return new;
end $$;
revoke all on function public.notify_invoice_email_problem() from public,anon,authenticated;
drop trigger if exists invoice_email_problem_notification on public.invoice_email_outbox;
create trigger invoice_email_problem_notification before update of status on public.invoice_email_outbox for each row execute function public.notify_invoice_email_problem();
drop trigger if exists invoice_reminder_problem_notification on public.invoice_reminder_outbox;
create trigger invoice_reminder_problem_notification before update of status on public.invoice_reminder_outbox for each row execute function public.notify_invoice_email_problem();

-- The occurrence and its delivery request commit together. A crash after invoice
-- generation cannot lose the first email or create another invoice on retry.
create or replace function public.generate_recurring_invoice_atomic(
  p_user_id text, p_template_id uuid, p_expected_date date, p_next_date date,
  p_header jsonb, p_items jsonb, p_expected_updated_at timestamptz
) returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare template public.recurring_invoices%rowtype; result jsonb;
begin
  select * into template from public.recurring_invoices where id = p_template_id and user_id = p_user_id for update;
  if not found or not template.is_active or template.next_date <> p_expected_date
     or template.updated_at is distinct from p_expected_updated_at then return null; end if;
  if p_next_date <= p_expected_date then raise exception 'Invalid next date' using errcode = '22023'; end if;
  result := public.save_invoice_atomic(p_user_id, p_header, p_items);
  if nullif(trim(p_header->>'client_email'),'') is not null then
    insert into public.invoice_email_outbox(invoice_id,user_id,recipient)
      values((result->>'id')::uuid,p_user_id,trim(p_header->>'client_email'));
  end if;
  update public.recurring_invoices set next_date = p_next_date,
    recurrence_anchor_date = coalesce(recurrence_anchor_date, p_expected_date) where id = template.id;
  return result;
end $$;

create or replace function public.claim_invoice_email(p_id uuid,p_lease_token uuid)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare job public.invoice_email_outbox;
begin
  select * into job from public.invoice_email_outbox where id = p_id for update;
  if not found or p_lease_token is null or job.status not in ('pending','sending') or job.next_attempt_at > now() or job.lease_until > now() then return null; end if;
  if not exists(select 1 from public.invoices where id = job.invoice_id and user_id = job.user_id and status in ('sent','paid')) then
    update public.invoice_email_outbox set status = 'cancelled',lease_token = null,lease_until = null where id = p_id; return null;
  end if;
  if job.first_attempt_at < now() - interval '23 hours' then
    update public.invoice_email_outbox set status = 'uncertain',lease_token = null,lease_until = null where id = p_id; return null;
  end if;
  update public.invoice_email_outbox set status = 'sending',lease_token = p_lease_token,lease_until = now() + interval '5 minutes',attempts = attempts + 1
    where id = p_id returning * into job;
  return to_jsonb(job);
end $$;

create or replace function public.prepare_invoice_email(p_id uuid,p_lease_token uuid,p_payload jsonb)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare job public.invoice_email_outbox;
begin
  select * into job from public.invoice_email_outbox where id = p_id for update;
  if not found or p_lease_token is null or job.lease_token is distinct from p_lease_token or job.lease_until <= now() then raise exception 'Email lease lost'; end if;
  if job.payload is not null then return job.payload; end if;
  if jsonb_typeof(p_payload) is distinct from 'object' or p_payload->>'to' is distinct from job.recipient
    or not(p_payload ? 'subject' and p_payload ? 'html') or jsonb_typeof(p_payload->'attachments') is distinct from 'array'
    or jsonb_array_length(p_payload->'attachments') <> 1 or octet_length(p_payload::text) > 3500000 then raise exception 'Invalid email payload'; end if;
  if jsonb_typeof(p_payload->'attachments'->0->'content') is distinct from 'string'
    or nullif(p_payload->'attachments'->0->>'filename','') is null then raise exception 'Invalid email attachment'; end if;
  update public.invoice_email_outbox set payload = p_payload where id = p_id;
  return p_payload;
end $$;

create or replace function public.begin_invoice_email_delivery(p_id uuid,p_lease_token uuid)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare job public.invoice_email_outbox;
begin
  select * into job from public.invoice_email_outbox where id = p_id for update;
  if not found or p_lease_token is null or job.lease_token is distinct from p_lease_token or job.lease_until <= now() or job.payload is null then raise exception 'Email lease lost'; end if;
  if job.first_attempt_at < now() - interval '23 hours' then
    update public.invoice_email_outbox set status = 'uncertain',lease_token = null,lease_until = null where id = p_id; return null;
  end if;
  if not exists(select 1 from public.invoices where id = job.invoice_id and user_id = job.user_id and status in ('sent','paid')) then
    update public.invoice_email_outbox set status = 'cancelled',lease_token = null,lease_until = null where id = p_id; return null;
  end if;
  update public.invoice_email_outbox set first_attempt_at = coalesce(first_attempt_at,now()),provider_attempts = provider_attempts + 1 where id = p_id returning * into job;
  return job.payload;
end $$;

create or replace function public.finish_invoice_email(p_id uuid,p_lease_token uuid,p_outcome text,p_provider_id text default null)
returns boolean language plpgsql security definer set search_path = pg_catalog, public as $$
declare job public.invoice_email_outbox;
begin
  select * into job from public.invoice_email_outbox where id = p_id for update;
  if not found or p_lease_token is null or job.lease_token is distinct from p_lease_token then raise exception 'Email lease lost'; end if;
  if p_outcome = 'sent' then
    update public.invoice_email_outbox set status = 'sent',provider_id = p_provider_id,sent_at = now(),lease_token = null,lease_until = null where id = p_id;
  elsif p_outcome = 'retry' then
    update public.invoice_email_outbox set status = case when attempts < 12 then 'pending' when first_attempt_at is null then 'failed' else 'uncertain' end,
      next_attempt_at = now() + make_interval(mins => least(60,5 * greatest(1,attempts))),lease_token = null,lease_until = null where id = p_id;
  elsif p_outcome = 'cancelled' then
    update public.invoice_email_outbox set status = 'cancelled',lease_token = null,lease_until = null where id = p_id;
  else raise exception 'Invalid email outcome'; end if;
  return true;
end $$;

-- Short-lived one-use invocation tokens, generated inside PostgreSQL by the
-- scheduler. No permanent secret is copied to cron SQL, logs, or browser code.
create table if not exists public.email_delivery_invocations (
  token_hash text primary key,
  expires_at timestamptz not null,
  claimed_at timestamptz
);
alter table public.email_delivery_invocations enable row level security;
revoke all on public.email_delivery_invocations from public,anon,authenticated;
grant all on public.email_delivery_invocations to service_role;

create or replace function public.claim_email_delivery_invocation(p_token text)
returns boolean language plpgsql security definer set search_path = pg_catalog,public as $$
declare principal text;
begin
  if p_token is null or p_token !~ '^[a-f0-9]{64}$' then return false; end if;
  update public.email_delivery_invocations set claimed_at = now()
    where token_hash = encode(sha256(convert_to(p_token,'UTF8')),'hex') and expires_at > now() and claimed_at is null returning token_hash into principal;
  return found;
end $$;

create or replace function public.dispatch_email_delivery()
returns bigint language plpgsql security definer set search_path = pg_catalog,public as $$
declare token text; request_id bigint;
begin
  delete from public.email_delivery_invocations where expires_at < now() - interval '1 day';
  if not exists(select 1 from public.invoice_email_outbox where status in ('pending','sending') and next_attempt_at <= now() and (lease_until is null or lease_until <= now()))
     and not exists(select 1 from public.invoice_reminder_outbox where status in ('pending','sending') and next_attempt_at <= now() and (lease_until is null or lease_until <= now())) then return null; end if;
  token := replace(gen_random_uuid()::text || gen_random_uuid()::text,'-','');
  insert into public.email_delivery_invocations(token_hash,expires_at) values(encode(sha256(convert_to(token,'UTF8')),'hex'),now() + interval '5 minutes');
  -- pg_net is installed by schedules/email-delivery.sql. Dynamic SQL keeps this
  -- migration testable on PostgreSQL installations without the optional module.
  execute 'select net.http_post(url := $1, headers := $2, body := $3, timeout_milliseconds := $4)' into request_id
    using 'https://fakturo.online/api/cron/email-delivery',jsonb_build_object('Content-Type','application/json','x-fakturo-delivery-token',token),'{}'::jsonb,65000;
  return request_id;
end $$;

-- Aggregate diagnostics for the owner UI. No recipient, invoice, payload or
-- authorization token is returned, and optional cron absence is reported safely.
create or replace function public.email_delivery_overview()
returns jsonb language plpgsql security definer set search_path = pg_catalog,public as $$
declare scheduled boolean := false; pending bigint; uncertain bigint; failed bigint;
begin
  if to_regclass('cron.job') is not null then
    execute 'select exists(select 1 from cron.job where jobname = $1 and active = true)'
      into scheduled using 'fakturo-email-delivery';
  end if;
  select (select count(*) from public.invoice_email_outbox where status in ('pending','sending')) +
    (select count(*) from public.invoice_reminder_outbox where status in ('pending','sending')) into pending;
  select (select count(*) from public.invoice_email_outbox where status = 'uncertain') +
    (select count(*) from public.invoice_reminder_outbox where status = 'uncertain') into uncertain;
  select count(*) into failed from public.invoice_email_outbox where status = 'failed';
  return jsonb_build_object('scheduled',scheduled,'pending',pending,'uncertain',uncertain,'failed',failed,
    'lastWorkerAt',(select max(claimed_at) from public.email_delivery_invocations));
end $$;

revoke all on function public.generate_recurring_invoice_atomic(text,uuid,date,date,jsonb,jsonb,timestamptz),public.claim_invoice_email(uuid,uuid),public.prepare_invoice_email(uuid,uuid,jsonb),public.begin_invoice_email_delivery(uuid,uuid),public.finish_invoice_email(uuid,uuid,text,text),public.claim_email_delivery_invocation(text),public.dispatch_email_delivery(),public.email_delivery_overview() from public,anon,authenticated;
grant execute on function public.generate_recurring_invoice_atomic(text,uuid,date,date,jsonb,jsonb,timestamptz),public.claim_invoice_email(uuid,uuid),public.prepare_invoice_email(uuid,uuid,jsonb),public.begin_invoice_email_delivery(uuid,uuid),public.finish_invoice_email(uuid,uuid,text,text),public.claim_email_delivery_invocation(text),public.email_delivery_overview() to service_role;
-- dispatch_email_delivery is only for the trusted database scheduler/admin role.
commit;
