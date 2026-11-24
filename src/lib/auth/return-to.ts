// Only known checkout, invoice-import and desktop-connection journeys may override the dashboard.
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
  // The homepage, exactly. Used by the promo card so a new account returns to see its codes.
  if (value === '/') return '/'
  const checkout = /^\/(?:cs\/|en\/|de\/|fr\/|es\/|it\/|pl\/|nl\/|pt\/|sk\/)?checkout\?([^?]+)$/.exec(value)
  if (checkout) {
    const query = new URLSearchParams(checkout[1])
    const plan = query.get('plan')
    const billing = query.get('billing')
    if (query.size === 2 && query.getAll('plan').length === 1 && query.getAll('billing').length === 1 &&
      (plan === 'start' || plan === 'pro') && (billing === 'monthly' || billing === 'annual')) {
      return `/checkout?plan=${plan}&billing=${billing}`
    }
    return '/dashboard'
  }
  const desktop = /^\/(?:cs\/|en\/|de\/|fr\/|es\/|it\/|pl\/|nl\/|pt\/|sk\/)?desktop\/connect\?state=([A-Za-z0-9_-]{43})&key=(B[A-Za-z0-9_-]{86})$/.exec(value)
  if (desktop) return `/desktop/connect?state=${desktop[1]}&key=${desktop[2]}`
  const match = /^\/(?:cs\/|en\/|de\/|fr\/|es\/|it\/|pl\/|nl\/|pt\/|sk\/)?invoices\/new\?generatorTransfer=([^&?]+)$/.exec(value)
  return match && isInvoiceTransferId(match[1]) ? invoiceTransferTarget(match[1]) : '/dashboard'
}

export function authReturnHref(route: '/sign-in' | '/sign-up' | '/sign-in/sso-callback', target: string): string {
  const safe = safeAuthReturnTo(target)
  return safe === '/dashboard' ? route : `${route}?returnTo=${encodeURIComponent(safe)}`
}
