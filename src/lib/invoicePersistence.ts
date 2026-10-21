import type { createServiceClient } from '@/lib/supabase'
import type { InvoiceItemDraft } from '@/types'

type Db = ReturnType<typeof createServiceClient>

/** Header and line replacements commit together; a failed item never erases the previous invoice. */
export async function saveInvoiceAtomic(db: Db, userId: string, header: Record<string, unknown>, items: InvoiceItemDraft[] | undefined, id: string | null = null, fallbackVat = 21) {
  return db.rpc('save_invoice_atomic', {
    p_user_id: userId,
    p_invoice_id: id,
    p_header: header,
    p_items: items?.map((item, position) => ({
      position, description: item.description, quantity: item.quantity, unit: item.unit || 'ks',
      unit_price: item.unit_price, vat_rate: item.vat_rate ?? fallbackVat,
    })) ?? null,
  })
}
