-- Import faktur z PDF (třeba z iDokladu). Apply after migration 20 and before deploying /api/import/pdf.
-- Additive: tři nepovinné sloupce u faktur, soukromý bucket pro původní PDF a jedna funkce.
-- Nenahrazuje save_invoice_atomic ani import_account_batch_atomic, jen je volá.
begin;

-- Zdroj importu. NULL = faktura vznikla ve Fakturu (nebo starším importem z ISDOC/CSV).
alter table public.invoices add column if not exists import_source text;
alter table public.invoices add column if not exists import_file_path text;
alter table public.invoices add column if not exists import_file_name text;
alter table public.invoices drop constraint if exists invoices_import_source_check;
alter table public.invoices add constraint invoices_import_source_check
  check (import_source is null or import_source in ('pdf'));
alter table public.invoices drop constraint if exists invoices_import_pdf_file_check;
alter table public.invoices add constraint invoices_import_pdf_file_check
  check ((import_source = 'pdf') = (import_file_path is not null));

-- Původní PDF leží v soukromém bucketu. Politiky pro anon/authenticated nejsou žádné, takže čte a zapisuje
-- jen server (service role) po ověření vlastníka. Veřejná adresa neexistuje, stažení jde přes /api/invoices/[id]/original.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('invoice-pdfs', 'invoice-pdfs', false, 4194304, array['application/pdf'])
on conflict (id) do update set public = false, file_size_limit = 4194304, allowed_mime_types = array['application/pdf'];

-- Faktura z PDF, volitelně i nový klient. Vše v jedné transakci pod stejným zámkem účtu jako ostatní zápisy faktur.
-- Číselnou řadu uživatele nemění: číslo je přesně to z dokladu a faktury s import_source se do výpočtu příštího čísla nepočítají.
create or replace function public.import_pdf_invoice_atomic(
  p_user_id text, p_header jsonb, p_items jsonb, p_file_path text, p_file_name text,
  p_client jsonb default null, p_client_limit integer default null
) returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare
  saved jsonb;
  client_result jsonb;
  created integer := 0;
  skipped integer := 0;
begin
  if nullif(p_user_id, '') is null
     or jsonb_typeof(p_header) is distinct from 'object'
     or nullif(p_header->>'invoice_number', '') is null
     or jsonb_typeof(p_items) is distinct from 'array'
     or jsonb_array_length(p_items) not between 1 and 100
     or nullif(p_file_path, '') is null
     or left(p_file_path, length(p_user_id) + 1) <> p_user_id || '/'
     or (p_client is not null and jsonb_typeof(p_client) is distinct from 'object')
     or (p_client_limit is not null and (p_client_limit < 0 or p_client_limit > 10000)) then
    raise exception 'Invalid PDF import' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('invoice:' || p_user_id, 0));
  if not exists(select 1 from public.users where id = p_user_id) then
    raise exception 'Account not found' using errcode = 'P0002';
  end if;
  if exists(select 1 from public.invoices where user_id = p_user_id and invoice_number = p_header->>'invoice_number') then
    return jsonb_build_object('status', 'duplicate', 'clientsCreated', 0, 'clientsSkippedByLimit', 0);
  end if;
  saved := public.save_invoice_atomic(p_user_id, p_header, p_items);
  update public.invoices
    set import_source = 'pdf', import_file_path = p_file_path, import_file_name = left(coalesce(p_file_name, ''), 200)
    where id = (saved->>'id')::uuid and user_id = p_user_id;
  if p_client is not null then
    client_result := public.import_account_batch_atomic(p_user_id, '[]'::jsonb, jsonb_build_array(p_client), p_client_limit);
    created := (client_result->>'clientsCreated')::integer;
    skipped := (client_result->>'clientsSkippedByLimit')::integer;
  end if;
  return jsonb_build_object('status', 'imported', 'id', saved->>'id', 'clientsCreated', created, 'clientsSkippedByLimit', skipped);
end;
$$;
revoke all on function public.import_pdf_invoice_atomic(text,jsonb,jsonb,text,text,jsonb,integer) from public, anon, authenticated;
grant execute on function public.import_pdf_invoice_atomic(text,jsonb,jsonb,text,text,jsonb,integer) to service_role;

commit;
