type RuntimeSource = 'request' | 'dependency' | 'handled'
type RuntimeArea = 'authentication' | 'database' | 'payments' | 'email' | 'documents' | 'import' | 'app' | 'other'
const errorCodes = ['UNEXPECTED_ERROR', 'DATABASE_QUERY_FAILED', 'ACCOUNT_CREATE_FAILED', 'EMAIL_SEND_FAILED', 'PDF_RENDER_FAILED', 'UPLOAD_FAILED', 'PROVIDER_REQUEST_FAILED', 'BILLING_REQUEST_FAILED', 'CONTACT_SAVE_FAILED', 'RECURRING_GENERATION_FAILED', 'INVOICE_EVENT_FAILED', 'EXCHANGE_RATE_FAILED', 'DEPENDENCY_UNAVAILABLE'] as const
type RuntimeCode = typeof errorCodes[number]

const areas: readonly string[] = ['authentication', 'database', 'payments', 'email', 'documents', 'import', 'app', 'other']
const methods: readonly string[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']

/** Only fixed operational fields cross this boundary. Never pass request/response data to console. */
export function logRuntimeError(input: { source: RuntimeSource; area: RuntimeArea; code?: RuntimeCode; method?: string; status?: number }) {
  console.error(JSON.stringify({
    event: 'fakturo.runtime_error',
    source: ['request', 'dependency', 'handled'].includes(input.source) ? input.source : 'handled',
    area: areas.includes(input.area) ? input.area : 'other',
    code: errorCodes.includes(input.code!) ? input.code : 'UNEXPECTED_ERROR',
    ...(methods.includes(input.method ?? '') ? { method: input.method } : {}),
    ...(Number.isInteger(input.status) && input.status! >= 400 && input.status! <= 599 ? { status: input.status } : {}),
  }))
}

// Classify framework route templates; never log the URL, search string, headers, IDs or error object.
export function runtimeArea(routeTemplate: string): RuntimeArea {
  if (/\/(?:clerk|sign-in|sign-up|desktop)(?:\/|$)/.test(routeTemplate)) return 'authentication'
  if (/\/(?:stripe|checkout)(?:\/|$)/.test(routeTemplate)) return 'payments'
  if (/\/(?:send|contact|support|inbound)(?:\/|$)/.test(routeTemplate)) return 'email'
  if (/\/import(?:\/|$)/.test(routeTemplate)) return 'import'
  if (/\/(?:pdf|invoices|expenses)(?:\/|$)/.test(routeTemplate)) return 'documents'
  return 'app'
}
