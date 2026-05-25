## Why

The client portal today is read-only: it shows GST filing-status and task tables, an invoice list, and a basic document up/download. The competitive audit flagged it as "too thin to drive adoption" — clients won't log in repeatedly, so the firm can't use it as a differentiator in its own pitch to clients. Turning the portal into an active self-service surface (deadlines they can see coming, documents the firm asks for and they upload, a feed of what changed, and paying invoices online) is the single highest-leverage way to make Bizotic One stickier and more sellable — without expanding into accounting features the firm doesn't offer.

## What Changes

- **Deadline calendar**: the portal surfaces upcoming GST filing deadlines and task deadlines for the client as a clear, urgency-coded calendar/list (overdue, due soon, upcoming) instead of a flat status table.
- **Document requests**: the firm can request specific documents from a client (title, note, optional due date); the client sees pending requests and uploads against them, and the firm sees fulfillment. Builds on the existing `ClientDocument` upload.
- **Portal activity feed & notifications**: the client sees a "what's new" feed (new document from the firm, new document request, filing status change) and gets an email when the firm uploads a document or raises a request, via the existing SES helper.
- **Online invoice payment** (config-gated): for an outstanding invoice, the portal offers "Pay online" via a Razorpay payment link when Razorpay is configured; the payment is recorded against the invoice on confirmation. When not configured, the portal shows the firm's payment instructions instead — never a broken button.
- Staff-side UI to create/track document requests for a client.

## Capabilities

### New Capabilities
- `portal-self-service`: the deadline calendar, document-request flow (client + staff side), and the portal activity feed + email notifications.
- `portal-online-payment`: paying an outstanding invoice from the portal via a config-gated Razorpay payment link, with the payment recorded against the invoice.

### Modified Capabilities
<!-- No requirement-level change to an existing openspec/specs/ capability; this is additive net-new portal behavior. -->

## Impact

- **Schema**: new `DocumentRequest` (tenant-scoped: organizationId, clientId, title, note?, dueDate?, status, fulfilledDocumentId?, createdById?, timestamps); new `PortalNotification` (tenant-scoped: organizationId, clientId, type, title, body?, readAt?, createdAt). Additive `db push` + `generate`, no destructive migration. Possible additive fields on `ClientDocument` (link a document to the request that fulfilled it).
- **Portal APIs/pages**: extend `/api/portal/status` (or add `/api/portal/deadlines`), add `/api/portal/document-requests` (list + fulfil), `/api/portal/notifications` (list + mark read), `/api/portal/invoices/[id]/pay` (config-gated). New portal pages: deadlines/calendar, requests, an activity feed; "Pay online" on the invoices page.
- **Staff APIs/pages**: `/api/document-requests` (create/list/track) + a panel on the client detail view.
- **Payments**: extend `src/lib/razorpay.js` with a `createRazorpayPaymentLink` helper and handle `payment_link.paid` in the existing Razorpay webhook to record a `Payment` and update invoice status. All config-gated and never-throws.
- **Email**: new SES templates (document requested, document shared) via `src/lib/email.js`.
- **No new third-party services** beyond the already-present Razorpay + SES.
