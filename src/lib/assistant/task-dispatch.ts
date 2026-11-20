import type { AppTask } from './tasks'

// Every handler keeps its original authentication, ownership, plan and invoice lifecycle checks.
// Model output never selects a URL, HTTP method, import, SQL query or handler name.
export async function dispatchTask(task: AppTask, original: Request): Promise<Response> {
  const headers = new Headers(original.headers)
  headers.delete('content-length')
  headers.set('Content-Type', 'application/json')
  const request = (path: string, method: string, body: unknown = task.payload) => new Request(new URL(path, original.url), { method, headers, ...(['DELETE', 'GET'].includes(method) ? {} : { body: JSON.stringify(body) }) })
  const params = { params: Promise.resolve({ id: task.id! }) }
  switch (task.operation) {
    case 'create_client': return (await import('../../app/api/clients/route')).POST(request('/api/clients', 'POST'))
    case 'update_client': return (await import('../../app/api/clients/[id]/route')).PUT(request(`/api/clients/${task.id}`, 'PUT'), params)
    case 'delete_client': return (await import('../../app/api/clients/[id]/route')).DELETE(request(`/api/clients/${task.id}`, 'DELETE'), params)
    case 'create_expense': return (await import('../../app/api/expenses/route')).POST(request('/api/expenses', 'POST', { category: 'ostatni', ...task.payload }))
    case 'update_expense': return (await import('../../app/api/expenses/[id]/route')).PATCH(request(`/api/expenses/${task.id}`, 'PATCH'), params)
    case 'delete_expense': return (await import('../../app/api/expenses/[id]/route')).DELETE(request(`/api/expenses/${task.id}`, 'DELETE'), params)
    case 'mark_invoice_paid': case 'mark_invoice_unpaid':
      return (await import('../../app/api/invoices/[id]/route')).PATCH(request(`/api/invoices/${task.id}`, 'PATCH', { status: task.operation === 'mark_invoice_paid' ? 'paid' : 'sent' }), params)
    case 'copy_invoice': return (await import('../../app/api/invoices/[id]/copy/route')).POST(request(`/api/invoices/${task.id}/copy`, 'POST'), params)
    case 'delete_invoice': return (await import('../../app/api/invoices/[id]/route')).DELETE(request(`/api/invoices/${task.id}`, 'DELETE'), params)
    case 'send_invoice': return (await import('../../app/api/invoices/[id]/send/route')).POST(request(`/api/invoices/${task.id}/send`, 'POST'), params)
    case 'pause_recurring': case 'resume_recurring':
      return (await import('../../app/api/recurring/[id]/route')).PATCH(request(`/api/recurring/${task.id}`, 'PATCH', { is_active: task.operation === 'resume_recurring' }), params)
    case 'delete_recurring': return (await import('../../app/api/recurring/[id]/route')).DELETE(request(`/api/recurring/${task.id}`, 'DELETE'), params)
    case 'create_template': return (await import('../../app/api/item-templates/route')).POST(request('/api/item-templates', 'POST'))
    case 'delete_template': return (await import('../../app/api/item-templates/[id]/route')).DELETE(request(`/api/item-templates/${task.id}`, 'DELETE'), params)
    case 'set_reminders': return (await import('../../app/api/settings/reminders/route')).PUT(request('/api/settings/reminders', 'PUT'))
    case 'update_invoice': {
      const handler = await import('../../app/api/invoices/[id]/route')
      const response = await handler.GET(request(`/api/invoices/${task.id}`, 'GET'), params)
      if (!response.ok) return response
      const invoice = await response.json()
      return handler.PUT(request(`/api/invoices/${task.id}`, 'PUT', { ...invoice, ...task.payload, items: task.payload.items ?? invoice.invoice_items, status: 'draft' }), params)
    }
    case 'create_invoice_draft': {
      const { auth } = await import('@clerk/nextjs/server')
      const { createServiceClient } = await import('../supabase')
      const { generateInvoiceNumber } = await import('../utils')
      const { invoiceSender } = await import('./invoice-context')
      const { userId } = await auth()
      if (!userId) return Response.json({ code: 'UNAUTHORIZED' }, { status: 401 })
      const db = createServiceClient()
      const [profile, last] = await Promise.all([
        invoiceSender(userId),
        db.from('invoices').select('invoice_number').eq('user_id', userId).is('import_source', null).order('created_at', { ascending: false }).limit(1).maybeSingle(),
      ])
      if (last.error || !profile.name) return Response.json({ code: 'INVALID' }, { status: 409 })
      const p = profile
      const invoicePayload = { ...task.payload }
      delete invoicePayload.client_id
      const body = { invoice_type: 'faktura', status: 'draft', invoice_number: generateInvoiceNumber(last.data?.invoice_number), sender_name: p.name, sender_address: p.address ?? '', sender_city: p.city ?? '', sender_zip: p.zip ?? '', sender_country: p.country, sender_ico: p.ico ?? '', sender_dic: p.dic ?? '', sender_bank: p.bank_account ?? '', sender_iban: p.iban ?? '', sender_email: p.email ?? '', sender_phone: p.phone ?? '', payment_method: 'bank_transfer', reverse_charge: false, ...invoicePayload }
      return (await import('../../app/api/invoices/route')).POST(request('/api/invoices', 'POST', body))
    }
  }
}
