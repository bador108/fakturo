import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase';
import { getEffectivePlan } from '@/lib/stripe';
import { isPaid, getUserPlan, freeClientLimitHit, FREE_CLIENT_LIMIT } from '@/lib/plan';
import { saveInvoiceAtomic } from '@/lib/invoicePersistence';
import { generateInvoiceNumber } from '@/lib/utils';
import { getUserRegion } from '@/lib/userCountry';
import { apiT } from '@/lib/apiLocale';
import { parseInvoiceBody } from '@/lib/invoiceValidation';
import { exchangeRateForIssue, isLocked, logInvoiceEvent } from '@/lib/invoiceLifecycle';
import type { Invoice } from '@/types';

// GET /api/invoices/[id] - Načtení detailu faktury
export async function GET(
  _req: Request,
  { params: paramsPromise }: { params: Promise<{ id: string }> }
) {
  const params = await paramsPromise
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const db = createServiceClient();

  const { data, error } = await db
    .from('invoices')
    .select('*, invoice_items(*)')
    .eq('id', params.id)
    .eq('user_id', userId)
    .single();

  if (error || !data) {
    return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
  }

  return NextResponse.json(data);
}

// PUT /api/invoices/[id] - Úprava faktury
export async function PUT(
  req: Request,
  { params: paramsPromise }: { params: Promise<{ id: string }> }
) {
  const params = await paramsPromise
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const t = await apiT(req);
    // Stejná kontrola jako při vytvoření — vystavená faktura musí být úplná
    const parsed = parseInvoiceBody(await req.json().catch(() => null));
    if ('error' in parsed) {
      return NextResponse.json({ error: t(parsed.error), code: 'INVALID', fields: parsed.fields }, { status: 400 });
    }
    const { items, ...invoiceData } = parsed.data;
    // Jazyk dokladu jen když je vybraný (sloupec přidává migrace 13)
    if (!invoiceData.language) delete invoiceData.language;

    const db = createServiceClient();
    const { country } = await getUserRegion(userId);

    // Ověření, že faktura patří přihlášenému uživateli
    const { data: existing } = await db
      .from('invoices')
      .select('id, currency, status, invoice_type, exchange_rate, sender_logo_url')
      .eq('id', params.id)
      .eq('user_id', userId)
      .single();

    if (!existing) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    // Vystavený doklad je uzamčený — opravuje se opravným dokladem, ruší stornem
    if (isLocked(existing)) {
      return NextResponse.json({ error: t('invoiceLocked'), code: 'LOCKED' }, { status: 409 });
    }
    // Opravný doklad a DDPP vznikají jen z původního dokladu a svůj typ si drží; běžný doklad se na ně přepnout nedá
    const derived = existing.invoice_type === 'opravny' || existing.invoice_type === 'ddpp';
    if (derived) invoiceData.invoice_type = existing.invoice_type;
    else if (invoiceData.invoice_type === 'opravny' || invoiceData.invoice_type === 'ddpp') {
      return NextResponse.json({ error: t('invalidData'), code: 'INVALID' }, { status: 400 });
    }
    // Při vystavení kurz ČNB k DUZP pro přepočet DPH na Kč; opravný doklad drží kurz původní faktury
    if (invoiceData.status === 'sent') {
      invoiceData.exchange_rate = existing.invoice_type === 'opravny'
        ? existing.exchange_rate
        : await exchangeRateForIssue(invoiceData as unknown as Invoice);
    }

    // Free: změnou odběratele se nesmí obejít limit klientů
    if (!isPaid(await getUserPlan(userId)) && await freeClientLimitHit(userId, invoiceData as { client_name?: string; client_ico?: string }, params.id)) {
      return NextResponse.json({ error: t('clientLimit', { limit: FREE_CLIENT_LIMIT }), code: 'START_REQUIRED' }, { status: 403 });
    }

    // Cizí měna = jiná než domácí měna země uživatele. Měnu, kterou faktura už má, jde upravit vždy
    // (např. staré faktury v Kč po přepnutí účtu na jinou zemi).
    const foreignCurrency = invoiceData.currency && invoiceData.currency !== country.currency && invoiceData.currency !== existing.currency;
    if (invoiceData.invoice_type === 'nabidka' || foreignCurrency) {
      const { data: user } = await db.from('users').select('plan, email').eq('id', userId).single();
      const effectivePlan = getEffectivePlan(user?.plan ?? 'free', user?.email);
      if (invoiceData.invoice_type === 'nabidka' && !isPaid(effectivePlan)) {
        return NextResponse.json({ error: t('quotesPaid'), code: 'START_REQUIRED' }, { status: 403 });
      }
      if (foreignCurrency && !isPaid(effectivePlan)) {
        return NextResponse.json({ error: t('foreignCurrencyPaid'), code: 'START_REQUIRED' }, { status: 403 });
      }
    }

    // Logo is Start+Pro. Free may keep an existing logo on a historical draft
    // (same URL) or clear it; attaching a new / forged URL is blocked. PDF and
    // public views still render whatever logo is already stored.
    if (invoiceData.sender_logo_url && invoiceData.sender_logo_url !== existing.sender_logo_url) {
      const { data: user } = await db.from('users').select('plan, email').eq('id', userId).single();
      if (!isPaid(getEffectivePlan(user?.plan ?? 'free', user?.email))) {
        return NextResponse.json({ error: t('logoPro'), code: 'START_REQUIRED' }, { status: 403 });
      }
    }

    // Aktualizace faktury — invoice_number může kolidovat (dvě otevřené záložky,
    // souběh s cron generováním opakovaných faktur), radši to vyřešit automaticky
    // přeplánováním čísla než poslat uživateli syrovou DB chybu.
    let updateError;
    let attemptNumber = invoiceData.invoice_number;
    for (let attempt = 0; attempt < 3; attempt++) {
      const result = await saveInvoiceAtomic(db, userId, { ...invoiceData, invoice_number: attemptNumber }, items, params.id, country.vatRates[0]);
      updateError = result.error;
      if (!updateError) break;
      if (updateError.code !== '23505') break;

      const { data: lastInvoice } = await db
        .from('invoices')
        .select('invoice_number')
        .eq('user_id', userId)
        .neq('id', params.id).is('import_source', null)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      attemptNumber = generateInvoiceNumber(lastInvoice?.invoice_number);
    }

    if (updateError) {
      if (updateError.code === '55000') return NextResponse.json({ error: t('invoiceLocked'), code: 'LOCKED' }, { status: 409 });
      if (updateError.code === 'P0002') return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
      const isDuplicate = updateError.code === '23505';
      return NextResponse.json(
        { error: isDuplicate ? t('duplicateNumber') : updateError.message, code: isDuplicate ? 'DUPLICATE_NUMBER' : undefined },
        { status: isDuplicate ? 409 : 500 }
      );
    }

    await logInvoiceEvent(db, params.id, userId, invoiceData.status === 'sent' ? 'issued' : 'updated');
    return NextResponse.json({ success: true, id: params.id });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// PATCH /api/invoices/[id]
//   { invoice_type: 'faktura' } → převod cenové nabídky na fakturu (vznikne koncept, vystavuje se přes PUT)
//   { status: 'paid' | 'sent' }  → označení vystaveného dokladu jako zaplaceného / nezaplaceného
export async function PATCH(
  req: Request,
  { params: paramsPromise }: { params: Promise<{ id: string }> }
) {
  const params = await paramsPromise
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const t = await apiT(req);
  const body = (await req.json().catch(() => ({}))) as { invoice_type?: string; status?: string };
  const db = createServiceClient();
  const now = new Date().toISOString();

  if (body.invoice_type === 'faktura') {
    const { data, error } = await db
      .from('invoices')
      .update({ invoice_type: 'faktura', status: 'draft', updated_at: now })
      .eq('id', params.id)
      .eq('user_id', userId)
      .eq('invoice_type', 'nabidka')
      .select('id');
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    if (!data?.length) return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    await logInvoiceEvent(db, params.id, userId, 'converted');
    return NextResponse.json({ success: true, id: params.id });
  }

  if (body.status === 'paid' || body.status === 'sent') {
    // Jen vystavený, nestornovaný doklad (koncept se nejdřív vystavuje)
    const { data, error } = await db
      .from('invoices')
      .update({ status: body.status, updated_at: now })
      .eq('id', params.id)
      .eq('user_id', userId)
      .in('status', ['sent', 'paid'])
      .select('id');
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    if (!data?.length) return NextResponse.json({ error: t('invalidData') }, { status: 409 });
    await logInvoiceEvent(db, params.id, userId, body.status === 'paid' ? 'paid' : 'unpaid');
    return NextResponse.json({ success: true, id: params.id });
  }

  return NextResponse.json({ error: t('invalidData') }, { status: 400 });
}

// DELETE /api/invoices/[id] - Smazání konceptu nebo cenové nabídky (vystavený doklad se jen stornuje)
export async function DELETE(
  req: Request,
  { params: paramsPromise }: { params: Promise<{ id: string }> }
) {
  const params = await paramsPromise
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const t = await apiT(req);
  const db = createServiceClient();

  // Nejdřív ověřit vlastníka — dřív se položky mazaly podle id faktury bez ohledu na to, čí je
  const { data: existing } = await db
    .from('invoices')
    .select('id, status, invoice_type')
    .eq('id', params.id)
    .eq('user_id', userId)
    .single();
  if (!existing) return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
  if (isLocked(existing)) {
    return NextResponse.json({ error: t('invoiceLockedDelete'), code: 'LOCKED' }, { status: 409 });
  }

  const { error } = await db.rpc('delete_invoice_atomic', { p_user_id: userId, p_invoice_id: params.id });

  if (error) {
    if (error.code === '55000') return NextResponse.json({ error: t('invoiceLockedDelete'), code: 'LOCKED' }, { status: 409 });
    if (error.code === 'P0002') return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
