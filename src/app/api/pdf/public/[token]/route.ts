import { NextResponse } from 'next/server'
import { logRuntimeError } from '@/lib/runtime-log'
import { createServiceClient } from '@/lib/supabase'
import { renderPdfFromHtml } from '@/lib/pdfBrowser'
import { PUBLIC_TOKEN_RE } from '@/lib/invoiceQr'
import { prepareInvoiceDocument } from '@/lib/invoiceRender'
import { checkRateLimit, getClientIp } from '@/lib/rateLimit'
import { apiT, requestLocale } from '@/lib/apiLocale'

// Puppeteer/Chromium potřebuje víc času než výchozích 10s, hlavně na cold startu
export const maxDuration = 30

const RATE_LIMIT_MAX = 10
const RATE_LIMIT_WINDOW_MIN = 60

// PDF faktury pro klienta z veřejného odkazu (/f/<token>). Bez přihlášení, takže je
// omezené podle IP — generování PDF přes Chromium je drahé.
export async function GET(req: Request, { params: paramsPromise }: { params: Promise<{ token: string }> }) {
  const params = await paramsPromise
  if (!PUBLIC_TOKEN_RE.test(params.token)) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const t = await apiT(req)
  const allowed = await checkRateLimit('pdf_generate_requests', getClientIp(req), RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MIN)
  if (!allowed) return NextResponse.json({ error: t('tooManyDownloads') }, { status: 429 })

  const db = createServiceClient()
  const { data: invoice } = await db
    .from('invoices')
    .select('*, invoice_items(*)')
    .eq('public_token', params.token)
    .single()

  if (!invoice || invoice.status === 'draft' || invoice.import_source) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  try {
    // Jazyk dokladu je uložený u faktury; bez něj podle stránky, ze které klient PDF stahuje.
    const { html, fileName } = await prepareInvoiceDocument(invoice, invoice.invoice_items ?? [], requestLocale(req))
    const pdfBuffer = await renderPdfFromHtml(html)
    return new NextResponse(new Uint8Array(pdfBuffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Cache-Control': 'private, no-store',
      },
    })
  } catch {
    logRuntimeError({ source: 'handled', area: 'documents', code: 'PDF_RENDER_FAILED', method: 'GET' })
    return NextResponse.json({ error: t('pdfFailed') }, { status: 500 })
  }
}
