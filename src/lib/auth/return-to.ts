// Only the generator-to-account journey may override the normal dashboard landing.
// Never turn a query-string value into an arbitrary navigation target.
const TRANSFER_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function isInvoiceTransferId(value: unknown): value is string {
  return typeof value === 'string' && TRANSFER_ID.test(value)
}

export function invoiceTransferTarget(id: string): string {
  return isInvoiceTransferId(id) ? `/invoices/new?generatorTransfer=${id}` : '/dashboard'
}

export function safeAuthReturnTo(value: unknown): string {
  if (typeof value !== 'string' || value.length > 180 || /[\\\r\n\t#]/.test(value)) return '/dashboard'
  const match = /^\/(?:cs\/|en\/|de\/|fr\/|es\/|it\/|pl\/|nl\/|pt\/|sk\/)?invoices\/new\?generatorTransfer=([^&?]+)$/.exec(value)
  return match && isInvoiceTransferId(match[1]) ? invoiceTransferTarget(match[1]) : '/dashboard'
}

export function authReturnHref(route: '/sign-in' | '/sign-up' | '/sign-in/sso-callback', target: string): string {
  const safe = safeAuthReturnTo(target)
  return safe === '/dashboard' ? route : `${route}?returnTo=${encodeURIComponent(safe)}`
}
