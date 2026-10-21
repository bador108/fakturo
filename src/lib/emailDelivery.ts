import { deliverReminderOutbox } from '@/lib/reminders'
import { runInvoiceEmailOutbox } from '@/lib/invoiceEmailDelivery'

export async function runEmailDelivery() {
  const deadline = Date.now() + 50_000
  const reminders = await deliverReminderOutbox({ deadline, limit: 20 })
  const invoices = await runInvoiceEmailOutbox({ deadline, limit: 5 })
  return { sent: reminders.sent + invoices.sent, reminders: reminders.sent, invoices: invoices.sent, failed: reminders.failed + invoices.failed }
}
