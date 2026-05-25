## 1. Schema

- [x] 1.1 Add `DocumentRequest` (tenant: organizationId, clientId, title, note?, dueDate?, status OPEN|FULFILLED|CANCELLED default OPEN, fulfilledDocumentId?, createdById?, createdAt/updatedAt; indexes on [organizationId, clientId] and [organizationId, status])
- [x] 1.2 Add `PortalNotification` (tenant: organizationId, clientId, type, title, body?, readAt?, createdAt; index [organizationId, clientId, readAt])
- [x] 1.3 Add an optional link from `ClientDocument` to the request it fulfilled (nullable field) if needed; add `Client` back-relations
- [x] 1.4 Keep all new models tenant-scoped (NOT in GLOBAL_MODELS); `db push` + `generate`; restart dev server

## 2. Deadline calendar

- [x] 2.1 Add `GET /api/portal/deadlines` (portalScope) returning the client's pending/overdue filings + open tasks-with-due-dates, bucketed overdue / due-soon (≤7d) / upcoming
- [x] 2.2 New portal page (calendar/list view) with urgency colour-coding and an empty state; add to `PortalNav`

## 3. Document requests

- [x] 3.1 Staff: `GET/POST /api/document-requests` (forOrg) to create + list requests for a client; `PATCH` to cancel
- [x] 3.2 Staff UI: a document-requests panel on the client detail view (create request, see open/fulfilled/cancelled + linked document)
- [x] 3.3 Client: `GET /api/portal/document-requests` (portalScope) lists this client's requests
- [x] 3.4 Client: fulfil a request by uploading (reuse the `ClientDocument` S3 upload); link the document + flip status to FULFILLED
- [x] 3.5 New portal "Requests" page showing open requests with an upload action and fulfilled history

## 4. Activity feed & notifications

- [x] 4.1 Write a `PortalNotification` when the firm uploads a document for the client, raises a document request, or a filing status changes to FILED / becomes OVERDUE
- [x] 4.2 `GET /api/portal/notifications` (list + unread count) and `POST` (mark read), portalScope
- [x] 4.3 Portal activity feed UI + unread badge in `PortalNav`
- [x] 4.4 SES email for high-signal events (document shared, document requested) via `src/lib/email.js`; never-throws (email failure must not block the action)

## 5. Online invoice payment (config-gated)

- [x] 5.1 Add `createRazorpayPaymentLink({ amount, invoice, customer })` to `src/lib/razorpay.js` (REST `POST /v1/payment_links`, never-throws)
- [x] 5.2 `POST /api/portal/invoices/[id]/pay` (portalScope): for an outstanding invoice, create a payment link and return its URL; 503/instructions when Razorpay not configured
- [x] 5.3 Handle `payment_link.paid` in the existing Razorpay webhook (signature-verified): create a `Payment` and update invoice status, idempotent on the Razorpay payment id
- [x] 5.4 Portal invoices page: "Pay online" for outstanding invoices when configured; firm payment instructions otherwise; no action on paid invoices

## 6. Verification

- [x] 6.1 `npm run build` passes; `npm run lint` no new errors
- [x] 6.2 Re-run `scripts/test_tenant_isolation.js` and `scripts/test_portal_isolation.js` — still green (extend the portal test to cover the new models if quick)
- [x] 6.3 Deadlines: a client sees only their own filings/tasks, correctly bucketed; empty state works
- [x] 6.4 Document requests: staff create → client uploads → request marked fulfilled + document linked; all scoped; staff sees fulfillment
- [x] 6.5 Notifications: high-signal events create feed rows + email; email failure is non-fatal; feed is client-scoped and markable read
- [x] 6.6 Payment: with Razorpay configured a link is created and `payment_link.paid` records the payment once (idempotent, signature-checked); with it unconfigured the portal shows instructions and nothing throws
