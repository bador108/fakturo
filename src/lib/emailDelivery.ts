import { deliverReminderOutbox } from '@/lib/reminders'
import { runInvoiceEmailOutbox } from '@/lib/invoiceEmailDelivery'

export async function runEmailDelivery() {
  const deadline = Date.now() + 50_000
  // Independent queues get the same bounded window. A reminder provider timeout
  // must not consume the time reserved for preparing the first invoice PDF.
  const [reminders, invoices] = await Promise.all([
    deliverReminderOutbox({ deadline, limit: 20 }),
    runInvoiceEmailOutbox({ deadline, limit: 5 }),
  ])
  return { sent: reminders.sent + invoices.sent, reminders: reminders.sent, invoices: invoices.sent, failed: reminders.failed + invoices.failed }
}
