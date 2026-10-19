# Product events

The existing Google Analytics 4 property receives these events only after the
visitor accepts analytics cookies. This uses the free GA4 event collection; it
does not add paid Vercel custom events or another provider. `NEXT_PUBLIC_GA_ID`
can override the existing public property ID.

| Event | Trigger |
| --- | --- |
| `generator_started` | First intentional edit in the public generator |
| `generator_pdf_downloaded` | PDF request succeeds and a download starts |
| `generator_transfer_started` | User chooses to save the generated draft in an account |
| `sign_up_completed` | Clerk confirms registration and activates the session; not a sign-in |
| `invoice_saved` | A create/update request succeeds |
| `first_invoice_saved` | A create succeeds and the server confirms it is the first stored invoice in that account |
| `onboarding_step_clicked` | A step in the first-use guide is opened |
| `onboarding_completed` | The enrolled first-use guide observes the completed setup |

The helper accepts only predefined enums for language, source, registration method,
document type, draft/issued status, create/update action and onboarding step. It
discards arbitrary properties at runtime. No account/customer/document IDs,
customer names, emails, invoice amounts, item descriptions, tokens, query strings
or document titles are sent. Page titles are always `Fakturo`; dynamic route parts
are replaced with placeholders and shared `/f/` and `/ucetni/` links are excluded.
Vercel page URLs use the same route normalization.

No event queue, dedupe storage or Google script is created before consent. After
consent, Google may queue safe events while its script loads. Completed sign-ups
are deduplicated in memory and, when available, by a SHA-256 account marker in
tab session storage; the account identifier itself is never stored or sent.
Blocking analytics/storage never blocks registration or saving documents.

Traffic attribution uses official GA4 `campaign_source` / `campaign_medium`
fields with fixed source/channel labels: selected search engines, selected social
networks, newsletter/email, partner, generic referral or direct. Recognized
`utm_source` / `utm_medium` values are reduced to these enums; arbitrary campaign
names, parameters, search terms and complete referrer URLs are discarded. Unknown
external domains become generic `referral`; internal URLs and OAuth/authentication
providers are ignored as acquisition sources. After consent, the first classified
source is retained as enum-only session storage for the current browser tab, so
a full Google OAuth redirect does not overwrite the original acquisition.
There is no capture or replay of attribution before consent, and the browser-tab
attribution is a privacy-conscious approximation rather than a full ad platform
attribution model.

`isFirstInvoice` is best-effort response metadata calculated by the server from
the signed-in user's earliest stored invoice after the save completes. Errors
return `false` without affecting the successful save. This measures the first
invoice currently in the account; deleting all invoices can produce another
first invoice later. It is not a lifetime billing/accounting counter. A durable
lifetime milestone would require a separate database marker.

## Inspecting results

In the existing GA4 property, use **Reports → Realtime** after accepting cookies
to confirm incoming event names. Standard event reports can take 24–48 hours.
In **Explore → Funnel exploration**, build the sequence `generator_started` →
`generator_pdf_downloaded` → `generator_transfer_started` → `sign_up_completed` →
`first_invoice_saved`. Register the bounded `source`, `method`, `invoice_type`,
`status`, `action` and `step` parameters as event-scoped custom dimensions if they
are useful for breakdowns. Only consenting visitors are represented; reports
must not be presented as a complete count of registrations or saved invoices.

Keep GA4 enhanced measurement for **form interactions**, **outbound clicks** and
**browser-history page changes** disabled in the data stream: this application
sends explicit safe pageviews/events and does not need automatic collection of
form values, outbound destinations or raw URLs. These property settings require
access to the GA4 administration UI and are not changed by a repository push.

Local checks validate consent, allowlists, redaction and deduplication. Actual
delivery to the production Google property requires testing the deployed site
and access to that property; local checks do not verify production reporting.
