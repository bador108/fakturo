-- Read-only checks after migrations 17-21. Run with the administrator connection.
select p.signature,
  to_regprocedure(p.signature) is not null as installed,
  case when to_regprocedure(p.signature) is null then false else
    not has_function_privilege('anon',p.signature,'execute') and
    not has_function_privilege('authenticated',p.signature,'execute') end as private
from unnest(array[
  'public.save_invoice_atomic(text,jsonb,jsonb,uuid)',
  'public.delete_invoice_atomic(text,uuid)',
  'public.consume_public_rate_limit(text,text,integer,integer)',
  'public.create_invoice_correction_atomic(text,uuid,jsonb,jsonb,boolean)',
  'public.claim_billing_checkout(text,jsonb)',
  'public.claim_billing_webhook(text,text)',
  'public.claim_invoice_reminder(uuid,uuid)',
  'public.import_account_batch_atomic(text,jsonb,jsonb,integer)',
  'public.claim_invoice_email(uuid,uuid)',
  'public.claim_email_delivery_invocation(text)',
  'public.dispatch_email_delivery()',
  'public.email_delivery_overview()'
]) as p(signature);
