import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { apiT } from '@/lib/apiLocale'
import { isSameOriginRequest } from '@/lib/ai/origin'
import { isLocked } from '@/lib/invoiceLifecycle'
import { MAX_BULK_DELETE, parseBulkDeleteBody, type BulkDeleteResult } from '@/lib/invoices/bulk-delete'

// POST /api/invoices/bulk-delete { ids: string[] } — hromadné smazání konceptů a nabídek.
// Každá faktura se maže stejnou atomickou funkcí jako při mazání jedné faktury
// (delete_invoice_atomic ověří vlastníka i zámek vystaveného dokladu ještě jednou v DB).
// Vystavené doklady se nemažou — ruší se stornem. Odpověď říká, co přesně se smazalo.
export async function POST(req: Request) {
  const headers = { 'Cache-Control': 'private, no-store' }
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers })
  if (!isSameOriginRequest(req)) return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers })

  const t = await apiT(req)
  const parsed = parseBulkDeleteBody(await req.json().catch(() => null))
  if ('error' in parsed) {
    return NextResponse.json(
      { error: parsed.error === 'TOO_MANY' ? t('bulkDeleteTooMany', { max: MAX_BULK_DELETE }) : t('invalidData'), code: parsed.error },
      { status: 400, headers },
    )
  }

  const db = createServiceClient()
  // Vlastnictví: načtou se jen faktury přihlášeného uživatele, cizí ID se tváří jako neexistující.
  const { data: owned, error: readError } = await db
    .from('invoices')
    .select('id, status, invoice_type')
    .eq('user_id', userId)
    .in('id', parsed.ids)
  if (readError) return NextResponse.json({ error: t('invalidData') }, { status: 500, headers })

  const byId = new Map((owned ?? []).map(inv => [String(inv.id).toLowerCase(), inv]))
  const result: BulkDeleteResult = { deleted: [], locked: [], notFound: [], failed: [] }

  for (const id of parsed.ids) {
    const inv = byId.get(id)
    if (!inv) { result.notFound.push(id); continue }
    if (isLocked(inv)) { result.locked.push(id); continue }
    const { error } = await db.rpc('delete_invoice_atomic', { p_user_id: userId, p_invoice_id: inv.id })
    if (!error) result.deleted.push(id)
    else if (error.code === '55000') result.locked.push(id)
    else if (error.code === 'P0002') result.notFound.push(id)
    else result.failed.push(id)
  }

  return NextResponse.json(result, { headers })
}
