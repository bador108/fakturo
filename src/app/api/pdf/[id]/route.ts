import { auth } from '@clerk/nextjs/server'
import { logRuntimeError } from '@/lib/runtime-log'
import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { renderPdfFromHtml } from '@/lib/pdfBrowser'
import { prepareInvoiceDocument } from '@/lib/invoiceRender'
import { getUserRegion } from '@/lib/userCountry'
import { apiT } from '@/lib/apiLocale'
import { originalPdfResponse } from '@/lib/import/pdf-server'

// Puppeteer/Chromium potřebuje víc času než výchozích 10s, hlavně na cold startu
export const maxDuration = 30

export async function GET(req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const db = createServiceClient()
  const { data: invoice, error } = await db
    .from('invoices')
    .select('*, invoice_items(*)')
    .eq('id', params.id)
    .eq('user_id', userId)
    .single()

  if (error || !invoice) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  // Faktura importovaná z PDF: stahuje se původní soubor, nový PDF se negeneruje
  if (invoice.import_source === 'pdf') return originalPdfResponse(db, userId, invoice)

  try {
    const { locale } = await getUserRegion(userId)
    const { html, fileName } = await prepareInvoiceDocument(invoice, invoice.invoice_items ?? [], locale)
    const pdfBuffer = await renderPdfFromHtml(html)

    return new NextResponse(new Uint8Array(pdfBuffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${fileName}"`,
      },
    })
  } catch {
    logRuntimeError({ source: 'handled', area: 'documents', code: 'PDF_RENDER_FAILED', method: 'GET' })
    const t = await apiT(req)
    return NextResponse.json({ error: t('pdfFailed') }, { status: 500 })
  }
}
