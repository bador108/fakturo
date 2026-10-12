-- Zákonné náležitosti dokladů: vazba opravného dokladu na původní fakturu (§ 45 ZDPH),
-- daňový doklad k přijaté platbě (DDPP) navázaný na zálohovou fakturu, kurz ČNB pro přepočet
-- DPH na Kč u faktur v cizí měně (§ 37 ZDPH) a historie změn dokladu.

alter table public.invoices
  add column if not exists related_invoice_id uuid references public.invoices(id) on delete restrict,
  add column if not exists related_invoice_number text,
  add column if not exists correction_reason text,
  add column if not exists exchange_rate numeric(14, 6);

alter table public.invoices drop constraint if exists invoices_invoice_type_check;
alter table public.invoices
  add constraint invoices_invoice_type_check
  check (invoice_type in ('faktura', 'zalohova', 'opravny', 'nabidka', 'ddpp'));

create index if not exists invoices_related_invoice_id_idx on public.invoices (related_invoice_id);

-- Historie dokladu: kdo a kdy ho vytvořil, upravil, vystavil, stornoval, opravil, označil jako zaplacený
create table if not exists public.invoice_events (
  id          uuid primary key default gen_random_uuid(),
  invoice_id  uuid not null references public.invoices(id) on delete cascade,
  user_id     text not null references public.users(id) on delete cascade,
  action      text not null,
  detail      jsonb,
  created_at  timestamptz not null default now()
);
create index if not exists invoice_events_invoice_id_idx on public.invoice_events (invoice_id, created_at);

-- Čte a zapisuje jen server (service role), z prohlížeče nic
alter table public.invoice_events enable row level security;
