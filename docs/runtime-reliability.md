# Web runtime reliability

## Recovery

`src/app/[locale]/error.tsx` keeps a failed page inside its working layout. The root
`error.tsx` also supplies a document when the locale layout fails; `global-error.tsx`
replaces a failed root layout. All use the same small, provider-independent screen,
with copy in all ten supported languages, a Next retry, a complete browser reload
and a locale-aware home link. Exception messages, stacks and request data are never
rendered. Root recovery starts in Czech, then selects the language from the URL.

This follows [Next 15 error boundaries](https://nextjs.org/docs/15/app/api-reference/file-conventions/error).
It handles render failures; expected API validation, event-handler and transport
errors still need their existing contextual UI. Global recovery is exercised in a
production build; the development error overlay takes precedence during development.

## Protected health check

`GET /api/health` accepts only `Authorization: Bearer <HEALTHCHECK_SECRET>`. Configure
a dedicated random secret of at least 32 characters in the server environment and
the monitor's secret store. Never place it in a URL, browser, repository, workflow
output or public environment variable. A missing/short secret returns 503; an invalid
authorization header returns 401, with no dependency requests. The exact route
bypasses Clerk middleware so an authentication-provider outage remains diagnosable;
the handler performs constant-time comparison of SHA-256 authorization digests.

Authenticated requests run six probes concurrently, each bounded to four seconds
with both an abort signal and a deadline race. The route has a ten-second Vercel
budget. There are no retries, writes, PDF generation, emails, payments or customer
record reads:

| Check | Read-only probe | Limitation |
| --- | --- | --- |
| `database` | Authenticated Supabase REST `HEAD /users?select=id&limit=0` | Verifies database access without returning rows; does not verify every migration or user policy. |
| `authentication` | Authenticated Clerk `GET /v1/jwks` | Verifies backend access; does not simulate interactive login. |
| `payments` | Authenticated Stripe `GET /v1/prices?limit=1` | Discards the response body; does not create or settle a payment. |
| `email` | Authenticated Resend `GET /domains?limit=1` | Discards domain data; a documented sending-only restriction is accepted as `restricted`. Does not send mail or establish delivery, domain verification, quota or queue health. |
| `invoiceEmailQueue` | Supabase REST `HEAD /invoice_email_outbox?select=id&limit=0` with `Prefer: count=exact` and status/age filters | Only a count is read from Content-Range; no row is returned. Requires migration 21. |
| `reminderQueue` | Same count-only request on `invoice_reminder_outbox` | Requires migration 18. |

Both delivery checks include `failed`/`uncertain` immediately and `pending`/`sending`
whose `created_at` is more than 30 minutes old. A nonzero aggregate count produces
`backlog` and HTTP 503. Missing tables/migrations, omitted or invalid exact counts,
query errors and timeouts are unhealthy. The reminder table currently has no
`failed` state; its text filter safely includes it for consistency. These checks
detect stalled retries and dead letters even when the provider API is reachable.

See [Clerk JWKS](https://clerk.com/docs/guides/sessions/manual-jwt-verification),
[Stripe price listing](https://docs.stripe.com/api/prices/list), and
[Resend error codes](https://resend.com/docs/api-reference/errors). Resend's
`401 restricted_api_key` means sending-only access; `403 restricted_api_key`
means an inactive key and remains unhealthy. No broader email key is needed.

The response contains only `status` (`ok`/`degraded`) and `checks`, whose fields are
`status`, `durationMs`, optional numeric `httpStatus`, and queue-only aggregate
`count`. Every dependency must be
`ok` or the documented email `restricted` state for HTTP 200; other states return
503. Responses are private, `no-store`, vary by authorization and are marked
`noindex`. Provider messages, response bodies, URLs, record IDs and credentials
never appear in this response or the application-owned health logs.

A scheduled monitor must treat 401, 503, non-JSON replies and connection/timeouts
as failures. Source availability alone does not mean a production monitor has been
configured; its secret, schedule, successful baseline and alert destination need
separate verification. Queue counts detect old work and dead letters; they do not
establish inbox delivery or inspect recipient content. Admin delivery controls
provide the separate manual review/retry workflow.

## Structured errors and privacy

`src/instrumentation.ts` uses the stable [Next 15 `onRequestError` hook](https://nextjs.org/docs/15/app/api-reference/file-conventions/instrumentation)
for uncaught server errors. `src/lib/runtime-log.ts` emits JSON to the existing
server runtime log stream. The entry contains a fixed event, an allowlisted source,
area and error code, and optional allowlisted HTTP method and bounded numeric
HTTP status. It never serializes an exception, message, stack, request, URL/query,
headers, cookies, session, customer identity, invoice data or provider payload.
Handled failures in invoicing, PDF, email, uploads, billing and contact paths use
the same logger. Classification uses framework route templates only and emits a
coarse area, never the template or resolved path.

Search existing Vercel runtime logs for `fakturo.runtime_error` and group by `area`
and `code`. This adds no service, account, paid enrollment, log drain or browser
telemetry. Framework/provider-generated logs have their own retention and redaction
behavior; this application logger cannot sanitize logs emitted internally by Next,
Clerk or the hosting platform. Avoid sensitive values in thrown error messages too.

The Vercel connector's production grouped-error lookup returned 403 during this
work. Production runtime-log access, retention and alerting were therefore not
verified through that connector.

## Content Security Policy

`next.config.mjs` adds only `Content-Security-Policy-Report-Only`. It does not block
Clerk, Google, Stripe, inline Next scripts or other existing resources. The initial
strict baseline deliberately generates browser-console observations for legitimate
external and inline resources. There is no report collector because CSP payloads
can contain document URLs and access tokens. Before enforcement, inventory real
authenticated and payment flows and introduce an appropriate nonce/resource policy;
the report-only header itself provides no blocking protection.

## Local verification

`node --test tests/runtime-reliability.test.mjs` covers authorization before probes,
safe logging, scope-limited/inactive email keys, dependency failures, hung transports,
status/cache headers, every recovery language, Next retry and browser reload. It
uses local fixtures and performs no live provider mutations. Run the repository's
lint, types, regression suite and production build for integration validation.
