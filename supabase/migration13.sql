-- Migration 13: země a jazyk uživatele (vícejazyčná verze).
-- country: podle ní se počítá DPH na fakturách, poznámky na faktuře, měna a odhad daní.
-- locale: jazyk rozhraní a e-mailů, které Fakturo posílá klientům (upomínky, faktury).
-- Existující účty zůstávají české.
alter table public.users add column if not exists country text not null default 'CZ';
alter table public.users add column if not exists locale text not null default 'cs';

alter table public.users drop constraint if exists users_country_check;
alter table public.users add constraint users_country_check
  check (country in ('CZ','SK','US','GB','IE','DE','AT','FR','ES','IT','PL','NL','PT'));

alter table public.users drop constraint if exists users_locale_check;
alter table public.users add constraint users_locale_check
  check (locale in ('cs','en','de','fr','es','it','pl','nl','pt','sk'));

-- Jazyk dokladu (PDF, veřejný odkaz, e-mail klientovi). null = jazyk uživatele.
-- Český OSVČ tak může vystavit fakturu německému klientovi v němčině.
alter table public.invoices add column if not exists language text;
alter table public.recurring_invoices add column if not exists language text;
alter table public.invoices drop constraint if exists invoices_language_check;
alter table public.invoices add constraint invoices_language_check
  check (language is null or language in ('cs','en','de','fr','es','it','pl','nl','pt','sk'));
alter table public.recurring_invoices drop constraint if exists recurring_invoices_language_check;
alter table public.recurring_invoices add constraint recurring_invoices_language_check
  check (language is null or language in ('cs','en','de','fr','es','it','pl','nl','pt','sk'));

-- Sazby DPH se liší podle země (23 % PL/IE/PT, 13,5 % IE, 5,5 % FR…), pevný seznam 0/12/21 už nestačí.
alter table public.invoices drop constraint if exists invoices_vat_rate_check;
alter table public.invoices add constraint invoices_vat_rate_check
  check (vat_rate is null or (vat_rate >= 0 and vat_rate <= 30));
