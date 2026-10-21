export const HEALTH_TIMEOUT_MS = 4_000

type CheckStatus = 'ok' | 'restricted' | 'backlog' | 'unavailable' | 'timeout' | 'not_configured'
export type DependencyCheck = { status: CheckStatus; durationMs: number; httpStatus?: number; count?: number }
type Probe = { url: string; key?: string; headers?: Record<string, string>; method?: 'GET' | 'HEAD'; email?: boolean; count?: boolean }

async function probe(input: Probe, timeoutMs: number): Promise<DependencyCheck> {
  const started = Date.now()
  if (!input.key) return { status: 'not_configured', durationMs: 0 }
  const controller = new AbortController()
  let timeout: ReturnType<typeof setTimeout> | undefined
  const task = (async (): Promise<DependencyCheck> => {
    try {
      const response = await fetch(input.url, {
        method: input.method ?? 'GET',
        headers: { Authorization: `Bearer ${input.key}`, ...input.headers },
        cache: 'no-store', redirect: 'error', signal: controller.signal,
      })
      let status: CheckStatus = response.ok ? 'ok' : 'unavailable'
      let count: number | undefined
      if (input.count && response.ok) {
        const total = response.headers.get('content-range')?.match(/^(?:\d+-\d+|\*)\/(\d+)$/)?.[1]
        const parsed = total === undefined ? NaN : Number(total)
        if (!Number.isSafeInteger(parsed) || parsed < 0) status = 'unavailable'
        else { count = parsed; status = count === 0 ? 'ok' : 'backlog' }
      }
      // Resend explicitly distinguishes a valid sending-only key (401) from an inactive key (403).
      // This proves API access only; no health probe sends email or claims inbox delivery.
      if (input.email && response.status === 401) {
        const body: unknown = await response.json().catch(() => null)
        if (body && typeof body === 'object' && 'name' in body && body.name === 'restricted_api_key') status = 'restricted'
      }
      void response.body?.cancel().catch(() => {})
      return { status, durationMs: Date.now() - started, httpStatus: response.status, ...(count === undefined ? {} : { count }) }
    } catch {
      return { status: controller.signal.aborted ? 'timeout' : 'unavailable', durationMs: Date.now() - started }
    }
  })()
  try {
    // Race as well as abort: an uncooperative transport cannot hold the health response open.
    return await Promise.race([task, new Promise<DependencyCheck>(resolve => {
      timeout = setTimeout(() => {
        controller.abort()
        resolve({ status: 'timeout', durationMs: Date.now() - started })
      }, timeoutMs)
    })])
  } finally {
    clearTimeout(timeout)
  }
}

export async function checkDependencies(timeoutMs = HEALTH_TIMEOUT_MS) {
  const env = process.env
  let databaseUrl = ''
  let databaseOrigin = ''
  try {
    const url = new URL(env.NEXT_PUBLIC_SUPABASE_URL ?? '')
    if (url.protocol === 'https:' && !url.username && !url.password) {
      databaseOrigin = url.origin
      databaseUrl = new URL('/rest/v1/users?select=id&limit=0', databaseOrigin).href
    }
  } catch { /* Invalid configuration becomes a failed check, never a leaked URL. */ }
  // Both tables have created_at. Include dead letters immediately and retryable
  // work older than 30 minutes; no payload/recipient/record is returned by HEAD.
  const cutoff = new Date(Date.now() - 30 * 60 * 1000).toISOString()
  const queueProbe = (table: 'invoice_email_outbox' | 'invoice_reminder_outbox'): Probe => {
    if (!databaseOrigin) return { url: '', method: 'HEAD', count: true }
    const url = new URL(`/rest/v1/${table}`, databaseOrigin)
    url.searchParams.set('select', 'id')
    url.searchParams.set('limit', '0')
    url.searchParams.set('or', `(status.in.(failed,uncertain),and(status.in.(pending,sending),created_at.lt.${cutoff}))`)
    return { url: url.href, key: env.SUPABASE_SERVICE_ROLE_KEY, method: 'HEAD', count: true, headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY ?? '', Prefer: 'count=exact' } }
  }
  const [database, authentication, payments, email, invoiceEmailQueue, reminderQueue] = await Promise.all([
    probe({ url: databaseUrl, key: databaseUrl ? env.SUPABASE_SERVICE_ROLE_KEY : undefined, headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY ?? '' }, method: 'HEAD' }, timeoutMs),
    probe({ url: 'https://api.clerk.com/v1/jwks', key: env.CLERK_SECRET_KEY }, timeoutMs),
    probe({ url: 'https://api.stripe.com/v1/prices?limit=1', key: env.STRIPE_SECRET_KEY }, timeoutMs),
    probe({ url: 'https://api.resend.com/domains?limit=1', key: env.RESEND_API_KEY, email: true }, timeoutMs),
    probe(queueProbe('invoice_email_outbox'), timeoutMs),
    probe(queueProbe('invoice_reminder_outbox'), timeoutMs),
  ])
  const checks = { database, authentication, payments, email, invoiceEmailQueue, reminderQueue }
  return { status: Object.values(checks).every(check => check.status === 'ok' || check.status === 'restricted') ? 'ok' as const : 'degraded' as const, checks }
}
