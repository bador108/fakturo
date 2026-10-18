-- Faktík: atomic per-identity hourly quota and a shared daily AI budget.
-- No conversations or invoice contents are stored here.
create table if not exists public.faktik_usage (
  bucket text not null,
  window_start timestamptz not null,
  used integer not null default 0 check (used >= 0),
  primary key (bucket, window_start)
);
alter table public.faktik_usage enable row level security;
revoke all on public.faktik_usage from anon, authenticated;

create or replace function public.consume_faktik_quota(
  p_identity text,
  p_hour_limit integer default 20,
  p_day_limit integer default 200
) returns boolean
language plpgsql security definer
set search_path = pg_catalog, public
as $$
declare
  hour_start timestamptz := date_trunc('hour', now());
  day_start timestamptz := date_trunc('day', now() at time zone 'UTC') at time zone 'UTC';
  hour_used integer;
  day_used integer;
begin
  if p_identity is null or p_hour_limit is null or p_day_limit is null or p_identity !~ '^[a-f0-9]{64}$' or p_hour_limit not between 1 and 1000 or p_day_limit not between 1 and 10000 then
    raise exception 'Invalid quota configuration';
  end if;
  -- A short shared lock makes checking/updating both budgets one atomic operation.
  perform pg_advisory_xact_lock(hashtextextended('faktik-quota', 0));
  delete from public.faktik_usage where window_start < now() - interval '2 days';
  select used into hour_used from public.faktik_usage where bucket = p_identity and window_start = hour_start;
  select used into day_used from public.faktik_usage where bucket = 'global' and window_start = day_start;
  if coalesce(hour_used, 0) >= p_hour_limit or coalesce(day_used, 0) >= p_day_limit then return false; end if;
  insert into public.faktik_usage values (p_identity, hour_start, 1)
    on conflict (bucket, window_start) do update set used = public.faktik_usage.used + 1;
  insert into public.faktik_usage values ('global', day_start, 1)
    on conflict (bucket, window_start) do update set used = public.faktik_usage.used + 1;
  return true;
end;
$$;
revoke all on function public.consume_faktik_quota(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_faktik_quota(text, integer, integer) to service_role;
