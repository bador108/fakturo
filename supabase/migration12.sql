-- Soukromé úložiště pro exporty z jiných aplikací, které uživatel pošle k ručnímu převodu.
-- Čte a zapisuje jen server (service role), veřejné není.
insert into storage.buckets (id, name, public)
values ('imports', 'imports', false)
on conflict (id) do nothing;
