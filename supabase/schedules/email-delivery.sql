-- Enable AFTER migration21 and deployment of /api/cron/email-delivery.
-- Run as the Supabase postgres database administrator; no auth secret is needed.
-- Existing Vercel Hobby daily crons remain supported and unchanged.
begin;
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
-- Named cron.schedule updates an existing job with this name, so reruns are safe.
select cron.schedule('fakturo-email-delivery','*/10 * * * *','select public.dispatch_email_delivery();');
commit;
