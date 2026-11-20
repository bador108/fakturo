import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { ensureUser } from '@/lib/ensureUser'
import { getUserPlan, isPaid, FREE_CLIENT_LIMIT } from '@/lib/plan'
import { checkRateLimit } from '@/lib/rateLimit'
import { apiT } from '@/lib/apiLocale'
import { logRuntimeError } from '@/lib/runtime-log'
import { snapVatRate } from '@/lib/import/parse-utils'
import { PDF_MAX_BYTES, PDF_MIME, looksLikePdf, sanitizePdfInvoice } from '@/lib/import/pdf-sanitize'
import { PDF_BUCKET, senderProfile } from '@/lib/import/pdf-server'
import type { ImportResult } from '@/lib/import/types'

export const maxDuration = 30

// Uloží jednu potvrzenou fakturu z PDF: původní soubor do soukromého úložiště a řádek faktury s import_source = 'pdf'.
// Číselnou řadu uživatele nemění, číslo je přesně to z dokladu. Nový PDF se negeneruje.
export async function POST(req: Request) {
  const t = await apiT(req)
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  await ensureUser(userId)
  if (!await checkRateLimit('import_pdf_save', userId, 200, 10)) return NextResponse.json({ error: t('pdfTooManyRequests') }, { status: 429 })

  const form = await req.formData().catch(() => null)
  const file = form?.get('file')
  if (!(file instanceof File)) return NextResponse.json({ error: t('missingFile') }, { status: 400 })
  if (file.type !== PDF_MIME) return NextResponse.json({ error: t('pdfOnly') }, { status: 400 })
  if (file.size > PDF_MAX_BYTES) return NextResponse.json({ error: t('pdfTooLarge') }, { status: 413 })
  const bytes = new Uint8Array(await file.arrayBuffer())
  if (!looksLikePdf(bytes)) return NextResponse.json({ error: t('pdfOnly') }, { status: 400 })

  let raw: unknown = null
  try { raw = JSON.parse(String(form?.get('data') ?? '')) } catch { /* neplatná data → 400 níže */ }
  const input = sanitizePdfInvoice(raw)
  if (!input) return NextResponse.json({ error: t('pdfInvalidFields') }, { status: 400 })
  const status = form?.get('status') === 'sent' ? 'sent' : 'paid'
  const createClient = form?.get('createClient') === '1'

  const db = createServiceClient()
  // Soubor se nahraje na cestu pod ID uživatele; název od uživatele do cesty nejde.
  const path = `${userId}/${crypto.randomUUID()}.pdf`
  let uploaded = false
  try {
    const paidPlan = isPaid(await getUserPlan(userId))
    const sender = await senderProfile(db, userId)
    const { error: uploadError } = await db.storage.from(PDF_BUCKET).upload(path, bytes, { contentType: PDF_MIME, upsert: false })
    if (uploadError) throw uploadError
    uploaded = true

    const net = input.subtotal ?? input.total
    const vat = input.vat_amount ?? 0
    const rate = input.subtotal && input.vat_amount ? snapVatRate((input.vat_amount / input.subtotal) * 100) : 0
    const { data, error } = await db.rpc('import_pdf_invoice_atomic', {
      p_user_id: userId,
      p_header: {
        invoice_number: input.invoice_number, invoice_type: 'faktura', status,
        sender_name: sender.name, sender_address: sender.address ?? null, sender_city: sender.city ?? null,
        sender_zip: sender.zip ?? null, sender_country: sender.country ?? 'CZ', sender_ico: sender.ico ?? null,
        sender_dic: sender.dic ?? null, sender_email: sender.email ?? null, sender_phone: sender.phone ?? null,
        sender_bank: sender.bank ?? null, sender_iban: sender.iban ?? null,
        client_name: input.client.name, client_country: 'CZ', client_ico: input.client.ico ?? null, client_dic: input.client.dic ?? null,
        issue_date: input.issue_date, due_date: input.due_date, currency: input.currency,
        vat_payer: vat > 0, reverse_charge: false,
        subtotal: net, vat_amount: vat, total: input.total, variable_symbol: input.variable_symbol ?? null,
      },
      // Údaje o položkách PDF nedává: jedna souhrnná řádka, ať faktura odpovídá celkové částce na dokladu.
      p_items: [{ position: 0, description: t('pdfItemDescription'), quantity: 1, unit: 'ks', unit_price: net, vat_rate: rate }],
      p_file_path: path,
      p_file_name: file.name,
      p_client: createClient ? input.client : null,
      p_client_limit: paidPlan ? null : FREE_CLIENT_LIMIT,
    })
    if (error) throw error
    if (!data) throw new Error('IMPORT_RESULT_MISSING')
    if (data.status !== 'imported') {
      await db.storage.from(PDF_BUCKET).remove([path])
      return NextResponse.json({ imported: 0, duplicates: 1, invalid: 0, clientsCreated: 0, clientsSkippedByLimit: 0 } satisfies ImportResult)
    }
    return NextResponse.json({ imported: 1, duplicates: 0, invalid: 0, clientsCreated: data.clientsCreated, clientsSkippedByLimit: data.clientsSkippedByLimit } satisfies ImportResult)
  } catch {
    if (uploaded) await db.storage.from(PDF_BUCKET).remove([path]).catch(() => undefined)
    logRuntimeError({ source: 'handled', area: 'import', code: 'DATABASE_QUERY_FAILED', method: 'POST', status: 500 })
    return NextResponse.json({ error: t('importFailed') }, { status: 500 })
  }
}
