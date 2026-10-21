import { randomUUID } from 'node:crypto'
import { Resend, type CreateEmailOptions } from 'resend'
import { createServiceClient } from '@/lib/supabase'
import { renderPdfFromHtml } from '@/lib/pdfBrowser'
import { prepareInvoiceDocument, invoiceEmail } from '@/lib/invoiceRender'
import { renderBrandedEmail } from '@/lib/emailTemplate'
import { getUserRegion } from '@/lib/userCountry'

export const MAX_EMAIL_PDF_BYTES = 2 * 1024 * 1024

/** Durable delivery of the first recurring invoice, independent of generation. */
export async function runInvoiceEmailOutbox({ deadline = Date.now() + 50_000, limit = 5 }: { deadline?: number; limit?: number } = {}): Promise<{ sent: number; failed: number }> {
  const db = createServiceClient()
  const resend = new Resend(process.env.RESEND_API_KEY)
  const { data: pending, error } = await db.from('invoice_email_outbox').select('id,payload').in('status', ['pending', 'sending']).lte('next_attempt_at', new Date().toISOString()).order('created_at').limit(Math.min(20, Math.max(1, limit)))
  if (error) throw new Error('EMAIL_DATABASE_UNAVAILABLE')
  let sent = 0
  let failed = 0
  for (const row of pending ?? []) {
    if (deadline - Date.now() < (row.payload ? 12_000 : 35_000)) break
    const token = randomUUID()
    const { data: job, error: claimError } = await db.rpc('claim_invoice_email', { p_id: row.id, p_lease_token: token })
    if (claimError) throw new Error('EMAIL_DATABASE_UNAVAILABLE')
    if (!job) continue
    let outcome: 'sent' | 'retry' | 'cancelled' = 'retry'
    let providerId: string | null = null
    try {
      if (!job.payload) {
        const { data: invoice, error: invoiceError } = await db.from('invoices').select('*,invoice_items(*)').eq('id', job.invoice_id).eq('user_id', job.user_id).single()
        if (invoiceError || !invoice) throw new Error('EMAIL_INVOICE_UNAVAILABLE')
        if (!['sent', 'paid'].includes(invoice.status)) {
          outcome = 'cancelled'
        } else {
          const { locale } = await getUserRegion(job.user_id)
          const { html, ctx, fileName } = await prepareInvoiceDocument(invoice, invoice.invoice_items ?? [], locale)
          const pdf = await renderPdfFromHtml(html)
          if (!pdf.byteLength || pdf.byteLength > MAX_EMAIL_PDF_BYTES) throw new Error('EMAIL_PDF_TOO_LARGE')
          const { subject, bodyHtml } = invoiceEmail(invoice, ctx, true)
          const payload = {
            from: 'Fakturo <info@fakturo.online>', to: job.recipient,
            ...(invoice.sender_email ? { replyTo: invoice.sender_email } : {}), subject,
            html: renderBrandedEmail({ senderName: invoice.sender_name, bodyHtml, locale: ctx.locale }),
            // Base64 is stored, rather than a Buffer's JSON representation. Every
            // retry supplies the identical email and identical PDF bytes.
            attachments: [{ filename: fileName, content: Buffer.from(pdf).toString('base64') }],
          }
          const { error: prepareError } = await db.rpc('prepare_invoice_email', { p_id: row.id, p_lease_token: token, p_payload: payload })
          if (prepareError) throw new Error('EMAIL_DATABASE_UNAVAILABLE')
        }
      }
      if (outcome !== 'cancelled') {
        const { data: payload, error: beginError } = await db.rpc('begin_invoice_email_delivery', { p_id: row.id, p_lease_token: token })
        if (beginError) throw new Error('EMAIL_DATABASE_UNAVAILABLE')
        if (!payload) continue // atomically cancelled or outside the safe retry window
        if (deadline - Date.now() < 1_000) throw new Error('EMAIL_DEADLINE')
        const result = await resend.emails.send(payload as CreateEmailOptions, {
          idempotencyKey: `recurring-invoice/${job.id}`, signal: AbortSignal.timeout(Math.min(10_000, deadline - Date.now())),
        })
        providerId = result.data?.id ?? null
        outcome = !result.error && providerId ? 'sent' : 'retry'
      }
    } catch {
      // The durable record retains the failure for the next scheduled attempt.
      // Never log document content, recipient addresses or provider payloads.
      outcome = 'retry'
    }
    const { data: finished, error: finishError } = await db.rpc('finish_invoice_email', { p_id: row.id, p_lease_token: token, p_outcome: outcome, p_provider_id: providerId })
    if (finishError || finished !== true) throw new Error('EMAIL_DATABASE_UNAVAILABLE')
    if (outcome === 'sent') sent++
    else if (outcome === 'retry') failed++
  }
  return { sent, failed }
}
