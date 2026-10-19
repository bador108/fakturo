# First invoice workflow

## Generator to account

Both generator calls to action preserve the full editable invoice through sign-up
or sign-in, including Google. URLs contain an opaque transfer UUID; invoice data
stays in this browser for 30 minutes. A transfer binds to its first verified
account and cannot be restored under another account. Auth redirects accept only
the invoice-transfer destination, with the active interface language preserved.

After authentication, the invoice opens for review. The user explicitly saves
the draft; nothing is issued or emailed automatically. Currency and subscription
restrictions still apply. A failed transfer leaves a useful recovery message.

## Local form recovery

Generator drafts and editable account invoice/expense forms are retained locally
for 24 hours. Account forms are scoped to a server-verified account hash and
separate records. Draft fields are allowlisted; ownership, status, document IDs,
totals and receipt paths are not trusted from browser storage. Changed server
records invalidate stale local edits. Explicit saving or discarding clears the
relevant local draft. Receipt files must be selected again after closing the app.

## First-use guide

The dashboard guide uses the account's real supplier, bank, client and invoice
state. It links to existing settings/forms and opens the existing Faktík widget
with local guidance. Opening the guide sends no model request, preserves chat
history and unsent input, and performs no business operation. The guide can be
hidden and reopened; saved preferences are account scoped. Copy supports all ten
interface languages.

## Measurement and checks

Consent-aware GA4 events measure generator use, successful PDF downloads,
completed registrations and saved invoices without business details. See
[product-analytics.md](product-analytics.md) for event definitions and limitations.

```sh
npm run test:product
npm run test:assistant
npm run lint
npx tsc --noEmit
```

Browser checks use the real generator/forms and simulated local account endpoints
to exercise refresh, quick navigation, account changes, transfer and explicit
saving without writing real business data. Live Clerk OAuth and GA4 ingestion
also depend on the production services and are not established by those tests.
