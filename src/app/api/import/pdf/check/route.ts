import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { checkRateLimit } from '@/lib/rateLimit'
import { apiT } from '@/lib/apiLocale'
import { logRuntimeError } from '@/lib/runtime-log'
import { cleanIco, cleanText } from '@/lib/import/parse-utils'
import { lookupInvoiceAndClient } from '@/lib/import/pdf-server'

// Po úpravě čísla faktury nebo IČO ve formuláři: znovu ověří duplicitu a shodu s adresářem klientů.
export async function POST(req: Request) {
  const t = await apiT(req)
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!await checkRateLimit('import_pdf_check', userId, 600, 10)) return NextResponse.json({ error: t('pdfTooManyRequests') }, { status: 429 })

  const body = await req.json().catch(() => null) as { invoice_number?: unknown; client_ico?: unknown } | null
  const number = typeof body?.invoice_number === 'string' ? cleanText(body.invoice_number, 60) : undefined
  const ico = typeof body?.client_ico === 'string' ? cleanIco(body.client_ico) : undefined
  try {
    return NextResponse.json(await lookupInvoiceAndClient(createServiceClient(), userId, number, ico))
  } catch {
    logRuntimeError({ source: 'handled', area: 'import', code: 'DATABASE_QUERY_FAILED', method: 'POST', status: 500 })
    return NextResponse.json({ error: t('pdfReadFailed') }, { status: 500 })
  }
}
