## Context

The client portal is a separate auth lane: `portal_token` cookie, `aud:'portal'` JWT claim, verified by `src/lib/portalAuth.js`; `portalScope(portalUser)` returns `{ organizationId, clientId }` and every portal query filters by it. Current portal: `/api/portal/status` (filings + tasks), `/api/portal/invoices`, `/api/portal/documents` (up/download to S3), `/api/portal/consent`. Staff data is org-scoped via `forOrg`. Razorpay is wired for subscriptions only (`src/lib/razorpay.js`, REST via fetch, never-throws, config-gated by `isRazorpayConfigured()`), with a webhook at `/api/billing/razorpay/webhook`. SES email helpers live in `src/lib/email.js`/`ses.js`. This phase turns the read-only portal into an active self-service surface; it adds no accounting features.

## Goals / Non-Goals

**Goals:** a deadline calendar, a firm→client document-request loop, a portal activity feed + email notifications, and config-gated online invoice payment — all tenant- and client-scoped, degrading gracefully when Razorpay/SES are absent.

**Non-Goals:** GST 2A/2B reconciliation, e-invoicing, ITR/TDS, double-entry accounting (all out of scope for this firm). No real-time push to the portal (polling/feed is enough). No portal-side chat.

## Decisions

### 1. Deadlines are a read-only projection of existing data, not a new store
The deadline calendar derives from the client's `GstFilingEntry` (status PENDING/OVERDUE + dueDate) and `Task` (status + deadline) already returned by the portal scope — bucketed into overdue / due-soon (≤7 days) / upcoming. No new model.
- **Why:** the data already exists and is authoritative; a separate deadline store would drift.

### 2. Document requests are a first-class tenant model with a clear lifecycle
`DocumentRequest` (organizationId, clientId, title, note?, dueDate?, status: OPEN | FULFILLED | CANCELLED, fulfilledDocumentId?, createdById?, timestamps). Staff create requests; the client uploads a document against an open request (reusing the existing `ClientDocument` S3 upload), which links the document and flips the request to FULFILLED. Both sides are scoped (staff via `forOrg`, client via `portalScope`).
- **Why:** an explicit request object gives both sides a shared, auditable to-do list — far stickier than ad-hoc uploads. Reusing `ClientDocument` avoids a parallel file system.

### 3. Portal notifications are a lightweight per-client store + email, not a realtime channel
`PortalNotification` (organizationId, clientId, type, title, body?, readAt?, createdAt). Rows are written when the firm uploads a document for the client, raises a document request, or a filing status changes. The portal shows an unread count + feed and marks them read. An email goes out via SES for the high-signal events (document shared, document requested); SES failure is non-fatal.
- **Why:** clients aren't logged in continuously, so email is the real nudge; the in-portal feed is the running record. A realtime channel (Pusher) is overkill here and CLAUDE.md forbids long-lived SSE.

### 4. Online payment is config-gated Razorpay Payment Links, recorded via webhook
Add `createRazorpayPaymentLink({ amount, invoice, customer })` to `src/lib/razorpay.js` (REST `POST /v1/payment_links`, never-throws). The portal "Pay online" action creates a link for an outstanding invoice and redirects to Razorpay's hosted page. The existing webhook handles `payment_link.paid` (signature-verified) to create a `Payment` row and update the invoice status — idempotent on the Razorpay payment id. When `isRazorpayConfigured()` is false, the portal shows the firm's payment instructions (from settings) instead of a button.
- **Why:** payment links need no card UI and reuse the existing webhook + signature verification. Config-gating + never-throws keeps the portal working when billing isn't set up.
- **Trade-off:** a hosted redirect (not an embedded checkout) — simpler, safer, and provider-maintained.

### 5. Reuse the portal auth lane and tenant scoping everywhere
All new portal endpoints resolve data through `portalScope(portalUser)`; all new staff endpoints through `forOrg(user.organizationId)`. New models carry `organizationId` and are NOT added to `GLOBAL_MODELS`, so the tenant extension scopes them automatically.
- **Why:** isolation is the product's foundation; the existing `test_portal_isolation.js` / `test_tenant_isolation.js` must stay green.

## Risks / Trade-offs

- **Cross-client/tenant leakage in the portal** → every query goes through `portalScope`; new models are tenant-scoped; isolation tests re-run in verification.
- **Payment recorded twice / not recorded** → webhook is idempotent on the Razorpay payment id; "Pay online" only appears for outstanding invoices; if the webhook is missed, staff can still record payment manually as today.
- **Razorpay/SES not configured** → both are config-gated and never-throw; the portal shows instructions / skips email rather than erroring.
- **Notification spam** → only high-signal events notify by email; the feed holds the rest; clients already have a WhatsApp opt-out (Phase 4) — email here is portal-account email, transactional.
- **db push on additive models** → additive only (new tables, nullable columns); no destructive change. Pause at the DB step as usual.

## Migration Plan

1. Add `DocumentRequest` + `PortalNotification` (and any nullable `ClientDocument` link field); `db push` + `generate`; restart dev server.
2. Ship the deadline calendar (read-only projection) + portal feed.
3. Ship document requests (staff create + client fulfil) and the notification writes + emails.
4. Ship online payment last (config-gated): `createRazorpayPaymentLink`, the portal pay action, and the `payment_link.paid` webhook branch.
No backfill. Rollback = hide the new portal nav items / unset Razorpay; Phases 1–5 unaffected.

## Open Questions

- Notify by email on every filing-status change, or only when a return is FILED / becomes OVERDUE? (Assumption: only FILED and newly-OVERDUE — the high-signal transitions — to avoid noise.)
- Where do the firm's manual payment instructions (shown when Razorpay is off) come from? (Assumption: a field on company/org settings; if absent, show a generic "contact your firm to pay" message.)
- Should clients be able to cancel/decline a document request? (Assumption: no — they can only fulfil or leave open; staff cancel. Keeps the to-do list firm-controlled.)
