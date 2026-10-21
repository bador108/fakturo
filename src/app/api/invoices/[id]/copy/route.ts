import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase';
import { insertDerivedInvoice, logInvoiceEvent } from '@/lib/invoiceLifecycle';
import type { Invoice, InvoiceItem } from '@/types';

// Kopie dokladu jako nový koncept s dalším číslem (dřív se kopíroval i public_token → kopie spadla na unikátnosti)
export async function POST(_req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = createServiceClient();
  const { data: original, error } = await db
    .from('invoices')
    .select('*, invoice_items(*)')
    .eq('id', params.id)
    .eq('user_id', userId)
    .single();
  if (error || !original) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const today = new Date().toISOString().slice(0, 10);
  const dueDate = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);
  const items = ((original.invoice_items ?? []) as InvoiceItem[]).sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  // Opravný doklad a DDPP se kopírují jako běžná faktura — vazba na původní doklad se nepřenáší
  const type = original.invoice_type === 'opravny' || original.invoice_type === 'ddpp' ? 'faktura' : original.invoice_type;

  const copy = await insertDerivedInvoice(db, userId, original as Invoice,
    { status: 'draft', invoice_type: type, issue_date: today, duzp: today, due_date: dueDate }, items);
  if ('error' in copy) return NextResponse.json({ error: copy.error }, { status: 500 });

  await logInvoiceEvent(db, copy.id, userId, 'created', { copyOf: original.invoice_number });
  return NextResponse.json({ id: copy.id }, { status: 201 });
}
