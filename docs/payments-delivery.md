# Checkout, subscription webhooks and reminder delivery

Apply `supabase/migration18_payments_delivery.sql` and `supabase/migration21_invoice_email_delivery.sql` to the intended database **before** deploying the corresponding application changes, after the existing schema/migrations (including Start plan support and `invoice_reminders`). Both migrations are additive and preserve existing customer/subscription IDs and reminder history. The migrations themselves do not perform a payment, cancel a subscription or send an email.

Do not deploy only the source without the required migrations. Checkout and reminders fail closed when an RPC is missing; a Stripe event then receives 503 so Stripe can retry. After applying the migrations, verify service-role execution and that anon/authenticated roles cannot call private RPCs or read their tables. Keep the existing `STRIPE_*`, Resend and application URL environment configuration; no new reusable credential is required. Activate the scheduler only after the worker route is deployed, as described below.

## Checkout

- A per-user database lease serializes checkout requests. An open checkout is reused; changing the price/billing choice expires the earlier unpaid session first.
- Older unpaid checkout tabs belonging to the same user/customer are expired before another is offered. A completed checkout is checked against its current subscription: cancelled/expired subscriptions may subscribe again, while a newly completed active subscription goes to the portal even if it is not yet listed.
- The exact original request parameters and attempt ID are stored before contacting Stripe. Stripe idempotency therefore covers a function timeout after Stripe accepted the request but before its session ID was saved.
- Checkout expiry is one hour. If an unresolved request cannot be recovered from Stripe and its original expiry is under 30 minutes away, a new create request is held until that attempt expires, preserving the original request key and avoiding a replacement with an ambiguous outcome.
- A customer with an existing nonterminal subscription is sent to the Stripe customer portal instead of receiving a second subscription checkout. The actual price IDs/products are unchanged. The portal must allow the intended plan updates; its configuration is managed separately in Stripe. No active subscription is silently replaced or cancelled.
- New customer creation uses an idempotency key and a compare-and-set database write; database write errors cannot silently hand out an unbound customer ID.
- Existing duplicate subscriptions, if any, need review through the portal/Stripe. This change prevents new duplicates but intentionally does not cancel a customer's paid contract automatically.

## Webhooks

The handler verifies the raw signed body. For relevant events it obtains a per-customer lease, reads the current subscription list directly from Stripe, derives the plan from configured price IDs, then atomically commits the user plan/subscription ID and completed event ID. Historical event status/price is never used as the source of truth. Completed replays are acknowledged without rewriting state; concurrent processing and failed synchronization receive 503 and can be retried. Missing known user bindings and unknown active prices also fail rather than grant a guessed plan.

The application handles `checkout.session.completed`, `checkout.session.async_payment_succeeded`, and `customer.subscription.created`, `updated`, `deleted`. Keep the existing Stripe webhook events enabled; adding `created` and async payment success to the endpoint subscription is recommended if they were not previously selected. The existing update/deletion/completed events remain compatible.

## Reminders

Reminders are first enqueued with an immutable email payload. A database claim precedes the Resend call; the provider key is `invoice-reminder/<outbox UUID>`. Successful provider acceptance and the existing timeline history commit together. A retry sends the same payload and provider key. Current invoice status is checked by the claim, and plan access is checked before delivery. Pending delivery is retried independently of the current reminder-day offset.

Resend retains idempotency keys for **24 hours**. Automatic retry stops after **23 hours from the first attempt** and leaves `status = 'uncertain'` for manual reconciliation instead of risking a duplicate email. A lease lasts five minutes; a rejected provider request is eligible again after five minutes.

For an uncertain row, inspect the provider's delivery record using `provider_id`/the idempotency key before deciding whether an email needs another send. Never reset the first-attempt timestamp or assign a fresh key merely to force a retry.

The retry worker drains up to 20 reminders per invocation within a 50-second time budget; further rows remain queued for the next scheduled invocation. `invoice_reminders` continues recording accepted deliveries for the existing invoice timeline. Mail payloads and recipient addresses in both outboxes are private account data, so apply the normal database retention/access policy.

## Initial recurring invoice emails

Migration 21 replaces the recurring-generation RPC so invoice header, all items, the delivery request and next occurrence date commit together. A crash after generation cannot lose the email request or cause the retry worker to create another invoice. The recipient is captured when the occurrence is created.

`runInvoiceEmailOutbox` renders the saved owned invoice and stores a frozen JSON email payload before its first provider call. The PDF is stored as base64, capped at 2 MiB before encoding; it is not a serialized Node Buffer. Every retry uses the same bytes and `recurring-invoice/<outbox UUID>` key. PDF preparation failures are retried with a 5–60 minute delay, up to 12 attempts. Provider attempts use the same 23-hour safe retry window as reminders. Preparation failures before any provider attempt can end as `failed`; uncertain delivery ends as `uncertain`. Cancelled/draft invoices are not sent.

## Automatic retry schedule on the current Hobby hosting

The team's Vercel plan was verified as active **Hobby** on 2026-10-21. Hobby permits daily Vercel cron expressions only, so the existing daily generation/reminder entries remain unchanged. No paid plan upgrade is required for this implementation.

After deploying `/api/cron/email-delivery`, run `supabase/schedules/email-delivery.sql` as the Supabase database administrator. It enables the supported `pg_cron` and `pg_net` extensions and registers the named job `fakturo-email-delivery` every ten minutes. Rerunning the schedule setup updates the same named job. This installation is a separate production operation; presence of the source file alone does not activate it.

The scheduler only invokes the worker when a queue has eligible work. It creates a random one-use token, persists only its SHA256 hash and a five-minute expiry, and sends the token to the fixed HTTPS worker URL through `pg_net`. The service-role worker atomically claims it before draining either queue. Public roles cannot create or claim scheduler credentials. There is no permanent bearer secret embedded in SQL, a cron command or browser code. The endpoint rejects invalid, expired or replayed tokens.

The administrator's existing manual reminder action also drains initial invoice emails. Its response reports reminders sent, invoices sent and retryable failures separately. The control validates all three integer counters and rejects an unknown/malformed HTTP 200 result instead of displaying success. The settings control also displays private aggregate queue counts and scheduler readiness through authenticated `GET /api/admin/send-reminders`. No recipient or invoice content is exposed. Uncertain deliveries are never forced through this control. Terminal preparation failures and ambiguous deliveries create one localized in-app notification for the invoice owner.

Verify the named job is active and observe a claimed worker invocation before reporting automatic retries as running in production. If setup is absent, the administrator UI explicitly reports it instead of claiming that retries are enabled. Supabase scheduling and HTTP invocation must be verified on the actual hosted database; the local PostgreSQL tests stub only the native extension call contract.

## Verification

`node --test tests/payments-jobs.test.mjs tests/email-delivery.test.mjs tests/email-delivery-database.test.mjs` covers real TypeScript helpers/handlers and isolated PostgreSQL transactions. It checks checkout prevention/recovery, webhook errors/replays, atomic invoice-plus-email creation, frozen PDF retry, concurrent claims, expired delivery windows, scheduler token replay and private-role permissions. It performs no live payment or email send. `pg_net`/`pg_cron` native calls are contract stubs in the PostgreSQL tests; no HTTP request is sent from tests. Run project type/lint/build checks as part of integration.

Primary references: [Stripe idempotent requests](https://docs.stripe.com/api/idempotent_requests), [Stripe webhook ordering and retries](https://docs.stripe.com/webhooks), [Stripe subscription listing](https://docs.stripe.com/api/subscriptions/list), [Resend idempotency keys](https://resend.com/docs/dashboard/emails/idempotency-keys), [Vercel cron plan limits](https://vercel.com/docs/cron-jobs/usage-and-pricing), [Supabase scheduled HTTP invocation](https://supabase.com/docs/guides/functions/schedule-functions).
