import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { ensureUser } from '@/lib/ensureUser'
import { checkRateLimit } from '@/lib/rateLimit'
import { apiT } from '@/lib/apiLocale'
import { logRuntimeError } from '@/lib/runtime-log'
import { extractPdfText } from '@/lib/import/pdf-text'
import { parsePdfInvoiceText } from '@/lib/import/pdf-invoice'
import { PDF_MAX_BYTES, PDF_MIME, looksLikePdf } from '@/lib/import/pdf-sanitize'
import { lookupInvoiceAndClient, senderProfile } from '@/lib/import/pdf-server'

export const maxDuration = 30

// Přečte jedno PDF a vrátí návrh údajů k potvrzení. Nic neukládá, soubor se uloží až při potvrzení (/api/import/pdf/save).
export async function POST(req: Request) {
  const t = await apiT(req)
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  await ensureUser(userId)
  if (!await checkRateLimit('import_pdf_read', userId, 200, 10)) return NextResponse.json({ error: t('pdfTooManyRequests') }, { status: 429 })

  const form = await req.formData().catch(() => null)
  const file = form?.get('file')
  if (!(file instanceof File)) return NextResponse.json({ error: t('missingFile') }, { status: 400 })
  if (file.type !== PDF_MIME) return NextResponse.json({ error: t('pdfOnly') }, { status: 400 })
  if (file.size > PDF_MAX_BYTES) return NextResponse.json({ error: t('pdfTooLarge') }, { status: 413 })
  const bytes = new Uint8Array(await file.arrayBuffer())
  if (!looksLikePdf(bytes)) return NextResponse.json({ error: t('pdfOnly') }, { status: 400 })

  try {
    const db = createServiceClient()
    const own = await senderProfile(db, userId)
    const parsed = parsePdfInvoiceText(await extractPdfText(bytes), { ownIco: own.ico })
    const lookup = await lookupInvoiceAndClient(db, userId, parsed.fields.invoice_number, parsed.fields.client_ico)
    return NextResponse.json({ hasText: parsed.hasText, fields: parsed.fields, ...lookup })
  } catch {
    logRuntimeError({ source: 'handled', area: 'import', code: 'UNEXPECTED_ERROR', method: 'POST', status: 500 })
    return NextResponse.json({ error: t('pdfReadFailed') }, { status: 500 })
  }
}
