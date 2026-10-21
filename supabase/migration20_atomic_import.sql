-- Apply after migrations 17-19 before deploying /api/import.
-- An imported batch, its complete line items and new client rows commit together.
begin;

create or replace function public.import_client_name_key(p_name text)
returns text language sql immutable set search_path = pg_catalog, public as $$
  select btrim(regexp_replace(
    regexp_replace(lower(regexp_replace(normalize(coalesce(p_name, ''), NFD), U&'[\0300-\036F]', '', 'g')),
      '\y(s\.?\s?r\.?\s?o\.?|a\.?\s?s\.?|spol\.?|v\.?\s?o\.?\s?s\.?|k\.?\s?s\.?)\y', '', 'g'),
    '[^a-z0-9]+', ' ', 'g'));
$$;
revoke all on function public.import_client_name_key(text) from public, anon, authenticated;
grant execute on function public.import_client_name_key(text) to service_role;

create or replace function public.import_account_batch_atomic(
  p_user_id text, p_invoices jsonb, p_clients jsonb, p_client_limit integer default null
) returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare
  entry jsonb; party jsonb; saved jsonb;
  parties jsonb := p_clients;
  known text[]; keys text[];
  client_count integer; created integer := 0; skipped integer := 0;
  imported integer := 0; duplicates integer := 0;
begin
  if nullif(p_user_id, '') is null
     or jsonb_typeof(p_invoices) is distinct from 'array'
     or jsonb_typeof(p_clients) is distinct from 'array'
     or jsonb_array_length(p_invoices) > 200 or jsonb_array_length(p_clients) > 200
     or (p_client_limit is not null and (p_client_limit < 0 or p_client_limit > 10000)) then
    raise exception 'Invalid import batch' using errcode = '22023';
  end if;
  -- Use the same account lock as invoice create/edit/delete/correction. Duplicate
  -- checks stay inside this transaction so retries cannot create a second batch.
  perform pg_advisory_xact_lock(hashtextextended('invoice:' || p_user_id, 0));
  if not exists(select 1 from public.users where id = p_user_id) then
    raise exception 'Account not found' using errcode = 'P0002';
  end if;
  for entry in select value from jsonb_array_elements(p_invoices) loop
    if jsonb_typeof(entry->'header') is distinct from 'object'
       or nullif(entry->'header'->>'invoice_number', '') is null
       or jsonb_typeof(entry->'items') is distinct from 'array'
       or jsonb_array_length(entry->'items') not between 1 and 200
       or jsonb_typeof(entry->'client') is distinct from 'object' then
      raise exception 'Invalid imported invoice' using errcode = '22023';
    end if;
    if exists(select 1 from public.invoices where user_id = p_user_id and invoice_number = entry->'header'->>'invoice_number') then
      duplicates := duplicates + 1;
      continue;
    end if;
    -- Public forms are limited to 100 items by save_invoice_atomic. Historical
    -- imports already support 200: validate the header there, then insert every
    -- imported item here in the same surrounding transaction, without truncation.
    saved := public.save_invoice_atomic(p_user_id, entry->'header', null);
    insert into public.invoice_items (invoice_id, position, description, quantity, unit, unit_price, vat_rate)
      select (saved->>'id')::uuid, (line.ordinality - 1)::integer,
        line.item->>'description', (line.item->>'quantity')::numeric,
        coalesce(nullif(line.item->>'unit', ''), 'ks'), (line.item->>'unit_price')::numeric,
        (line.item->>'vat_rate')::numeric
      from jsonb_array_elements(entry->'items') with ordinality as line(item, ordinality);
    imported := imported + 1;
    parties := parties || jsonb_build_array(entry->'client');
  end loop;

  select count(*)::integer into client_count from public.clients where user_id = p_user_id;
  select coalesce(array_agg(k), array[]::text[]) into known from (
    select 'name:' || public.import_client_name_key(name) as k from public.clients where user_id = p_user_id
    union all
    select 'ico:' || ico from public.clients where user_id = p_user_id and nullif(ico, '') is not null
  ) existing_keys;
  for party in select value from jsonb_array_elements(parties) loop
    if jsonb_typeof(party) is distinct from 'object' or nullif(btrim(party->>'name'), '') is null then
      raise exception 'Invalid imported client' using errcode = '22023';
    end if;
    keys := array['name:' || public.import_client_name_key(party->>'name')];
    if nullif(party->>'ico', '') is not null then keys := array_append(keys, 'ico:' || (party->>'ico')); end if;
    if known && keys then continue; end if;
    known := known || keys;
    if p_client_limit is not null and client_count >= p_client_limit then
      skipped := skipped + 1;
      continue;
    end if;
    insert into public.clients (user_id, name, ico, dic, email, phone, address, city, zip, country)
      values (p_user_id, party->>'name', nullif(party->>'ico', ''), nullif(party->>'dic', ''),
        nullif(party->>'email', ''), nullif(party->>'phone', ''), nullif(party->>'address', ''),
        nullif(party->>'city', ''), nullif(party->>'zip', ''), coalesce(nullif(party->>'country', ''), 'CZ'));
    client_count := client_count + 1;
    created := created + 1;
  end loop;
  return jsonb_build_object('imported', imported, 'duplicates', duplicates,
    'clientsCreated', created, 'clientsSkippedByLimit', skipped);
end;
$$;
revoke all on function public.import_account_batch_atomic(text,jsonb,jsonb,integer) from public, anon, authenticated;
grant execute on function public.import_account_batch_atomic(text,jsonb,jsonb,integer) to service_role;

commit;
