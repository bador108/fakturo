-- Apply after migrations 1-16, before deploying the corresponding application.
-- Additive migration. Roll back application code first; keep these functions/data.
begin;

alter table public.recurring_invoices add column if not exists recurrence_anchor_date date;

alter table public.clients enable row level security;
drop policy if exists "clients: own" on public.clients;
create policy "clients: own" on public.clients to authenticated
  using (user_id = current_setting('request.jwt.claims', true)::json->>'sub')
  with check (user_id = current_setting('request.jwt.claims', true)::json->>'sub');
revoke all on public.clients from anon;

-- All callers are trusted server routes, with an authenticated Clerk user ID.
-- Invocations from public/anon/authenticated roles are explicitly prohibited below.
create or replace function public.save_invoice_atomic(
  p_user_id text, p_header jsonb, p_items jsonb, p_invoice_id uuid default null
) returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare
  header jsonb;
  result jsonb;
  existing public.invoices%rowtype;
  columns_sql text;
  values_sql text;
  allowed constant text[] := array[
    'invoice_number','invoice_type','status','variable_symbol','constant_symbol',
    'sender_name','sender_address','sender_city','sender_zip','sender_country','sender_ico','sender_dic',
    'sender_bank','sender_iban','sender_email','sender_phone','sender_logo_url','sender_business_registry','sender_web',
    'client_name','client_address','client_city','client_zip','client_country','client_ico','client_dic','client_email',
    'issue_date','duzp','due_date','currency','vat_rate','subtotal','vat_amount','total','vat_payer','reverse_charge',
    'payment_method','notes','accent_color','language','related_invoice_id','related_invoice_number','correction_reason','exchange_rate'
  ];
begin
  if nullif(p_user_id, '') is null or jsonb_typeof(p_header) is distinct from 'object'
     or (p_items is not null and (jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 100)) then
    raise exception 'Invalid invoice input' using errcode = '22023';
  end if;
  -- Serialize number allocation and edits for one account, without locking other accounts.
  perform pg_advisory_xact_lock(hashtextextended('invoice:' || p_user_id, 0));
  header := p_header - array['id','user_id','created_at','updated_at','public_token','invoice_items'];
  if exists(select 1 from jsonb_object_keys(header) k where not (k = any(allowed))) then
    raise exception 'Unknown invoice field' using errcode = '22023';
  end if;
  if p_invoice_id is not null then
    select * into existing from public.invoices where id = p_invoice_id and user_id = p_user_id for update;
    if not found then raise exception 'Invoice not found' using errcode = 'P0002'; end if;
    if existing.status <> 'draft' and existing.invoice_type <> 'nabidka' then
      raise exception 'Invoice locked' using errcode = '55000';
    end if;
  end if;
  -- Identifiers come from a fixed allowlist and are quoted. JSON values stay parameters.
  select string_agg(format('%I', k), ', ' order by k), string_agg(format('v.%I', k), ', ' order by k)
    into columns_sql, values_sql from jsonb_object_keys(header) k;
  if columns_sql is null then raise exception 'Empty invoice' using errcode = '22023'; end if;
  if p_invoice_id is null then
    execute format('insert into public.invoices (user_id, %s) select $2, %s from jsonb_populate_record(null::public.invoices, $1) v returning to_jsonb(invoices)', columns_sql, values_sql)
      into result using header, p_user_id;
  else
    execute format('update public.invoices set (%s) = (select %s from jsonb_populate_record(null::public.invoices, $1) v) where id = $2 and user_id = $3 returning to_jsonb(invoices)', columns_sql, values_sql)
      into result using header, p_invoice_id, p_user_id;
  end if;
  if p_items is not null then
    delete from public.invoice_items where invoice_id = (result->>'id')::uuid;
    insert into public.invoice_items (invoice_id, position, description, quantity, unit, unit_price, vat_rate)
      select (result->>'id')::uuid, x.position, x.description, x.quantity, x.unit, x.unit_price, x.vat_rate
      from jsonb_to_recordset(p_items) as x(position integer, description text, quantity numeric, unit text, unit_price numeric, vat_rate numeric);
  end if;
  return result;
end;
$$;
revoke all on function public.save_invoice_atomic(text,jsonb,jsonb,uuid) from public, anon, authenticated;
grant execute on function public.save_invoice_atomic(text,jsonb,jsonb,uuid) to service_role;

create or replace function public.delete_invoice_atomic(p_user_id text, p_invoice_id uuid)
returns boolean language plpgsql security definer set search_path = pg_catalog, public as $$
declare existing public.invoices%rowtype;
begin
  perform pg_advisory_xact_lock(hashtextextended('invoice:' || p_user_id, 0));
  select * into existing from public.invoices where id = p_invoice_id and user_id = p_user_id for update;
  if not found then raise exception 'Invoice not found' using errcode = 'P0002'; end if;
  if existing.status <> 'draft' and existing.invoice_type <> 'nabidka' then
    raise exception 'Invoice locked' using errcode = '55000';
  end if;
  -- invoice_items uses ON DELETE CASCADE; a failed header deletion retains its items.
  delete from public.invoices where id = p_invoice_id and user_id = p_user_id;
  return true;
end;
$$;
revoke all on function public.delete_invoice_atomic(text,uuid) from public, anon, authenticated;
grant execute on function public.delete_invoice_atomic(text,uuid) to service_role;

-- The due-date compare and template row lock make concurrent cron invocations safe.
-- The schedule advances in the same transaction as the invoice and all its items.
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
  update public.recurring_invoices set next_date = p_next_date,
    recurrence_anchor_date = coalesce(recurrence_anchor_date, p_expected_date) where id = template.id;
  return result;
end;
$$;
revoke all on function public.generate_recurring_invoice_atomic(text,uuid,date,date,jsonb,jsonb,timestamptz) from public, anon, authenticated;
grant execute on function public.generate_recurring_invoice_atomic(text,uuid,date,date,jsonb,jsonb,timestamptz) to service_role;

create table if not exists public.public_rate_limits (
  bucket text not null, key_hash text not null, window_start timestamptz not null,
  hits integer not null check (hits > 0), primary key (bucket, key_hash)
);
alter table public.public_rate_limits enable row level security;
revoke all on public.public_rate_limits from anon, authenticated;
create or replace function public.consume_public_rate_limit(p_bucket text, p_key_hash text, p_max integer, p_window_seconds integer)
returns boolean language plpgsql security definer set search_path = pg_catalog, public as $$
declare used integer;
begin
  if p_max < 1 or p_window_seconds < 1 or p_window_seconds > 86400 or length(p_key_hash) <> 64 then
    raise exception 'Invalid rate limit input' using errcode = '22023';
  end if;
  insert into public.public_rate_limits as r (bucket, key_hash, window_start, hits) values (p_bucket, p_key_hash, now(), 1)
  on conflict (bucket, key_hash) do update set
    hits = case when r.window_start <= now() - make_interval(secs => p_window_seconds) then 1 else least(r.hits + 1, p_max + 1) end,
    window_start = case when r.window_start <= now() - make_interval(secs => p_window_seconds) then now() else r.window_start end
  returning hits into used;
  return used <= p_max;
end;
$$;
revoke all on function public.consume_public_rate_limit(text,text,integer,integer) from public, anon, authenticated;
grant execute on function public.consume_public_rate_limit(text,text,integer,integer) to service_role;
commit;
