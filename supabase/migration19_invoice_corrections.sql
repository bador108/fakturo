-- Apply after migrations 17 and 18, before deploying the corresponding route.
-- The corrective invoice and cancellation of its original commit together.
begin;

create or replace function public.create_invoice_correction_atomic(
  p_user_id text, p_original_id uuid, p_header jsonb, p_items jsonb,
  p_cancel_original boolean default false
) returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare original public.invoices%rowtype; result jsonb;
begin
  if nullif(p_user_id, '') is null then raise exception 'Invalid account' using errcode = '22023'; end if;
  -- Match save_invoice_atomic's lock order: account lock before invoice row.
  perform pg_advisory_xact_lock(hashtextextended('invoice:' || p_user_id, 0));
  select * into original from public.invoices where id = p_original_id and user_id = p_user_id for update;
  if not found then raise exception 'Invoice not found' using errcode = 'P0002'; end if;
  if original.invoice_type not in ('faktura', 'ddpp') or original.status not in ('sent', 'paid', 'overdue') then
    raise exception 'Correction not allowed' using errcode = '55000';
  end if;
  result := public.save_invoice_atomic(p_user_id,
    p_header || jsonb_build_object(
      'invoice_type', 'opravny',
      'status', case when coalesce(p_cancel_original, false) then 'cancelled' else 'draft' end,
      'related_invoice_id', original.id,
      'related_invoice_number', original.invoice_number
    ), p_items);
  if coalesce(p_cancel_original, false) then
    update public.invoices set status = 'cancelled', updated_at = now()
      where id = original.id and user_id = p_user_id;
  end if;
  return result;
end;
$$;
revoke all on function public.create_invoice_correction_atomic(text,uuid,jsonb,jsonb,boolean) from public, anon, authenticated;
grant execute on function public.create_invoice_correction_atomic(text,uuid,jsonb,jsonb,boolean) to service_role;

commit;
