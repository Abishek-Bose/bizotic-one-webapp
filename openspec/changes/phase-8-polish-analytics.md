# Phase 8 — Polish, Wire-ups & Analytics

**Status:** PARTIALLY DONE (~25%)
**Goal:** Activity logging, notifications, analytics dashboards, sidebar finalization, testing

## Non-goals

- No automated test suite (manual testing only)
- No performance optimization pass

## What exists

- Revenue APIs: `/api/revenue/monthly`, `/api/revenue/weekly`, `/api/revenue/yearly`, `/api/revenue/by-client` — all done
- Notification system already exists (model + API + UI)
- Activity/AuditLog system exists

## Tasks

### 8.1 Create billing activity logger
- **Status:** TODO
- **Files:** `src/lib/billingActivity.js`
- **Details:** Utility to log all billing actions (invoice created/updated/deleted, payment recorded, expense added) to Activity model. Wire into all billing/payment/expense API routes.

### 8.2 Wire billing notifications
- **Status:** TODO
- **Files:** Modify billing API routes + `src/lib/notifications.js`
- **Details:** Trigger notifications on: Invoice created → notify client's BDM. Invoice sent → notify admin. Payment received → notify invoice creator. Invoice overdue → notify admin + BDM.

### 8.3 Extend revenue analytics
- **Status:** PARTIAL
- **Files:** `src/app/api/revenue/monthly/route.js`
- **Details:** Add paid/overdue/pending breakdown to monthly endpoint. Current implementation only groups paid invoices.

### 8.4 Update Dashboard StatsCards
- **Status:** TODO
- **Files:** `src/app/(admin)/admin/dashboard/page.js`, `src/app/(bdm)/bdm/dashboard/page.js`
- **Details:** Add billing stats: Total Invoiced, Collected, Outstanding, Overdue amounts. Use existing revenue APIs.

### 8.5 Sidebar final update
- **Status:** TODO
- **Files:** `src/components/Sidebar.js`
- **Details:** Ensure all new links present: Items, Billing (with expandable sub-menu for Sale Invoices, Estimates, Payments, etc.), Expenses. For both admin and BDM roles.

### 8.6 End-to-end manual testing
- **Status:** TODO
- **Details:** Full 14-step test flow: 1) Create item category + unit, 2) Create item, 3) Create client with GST details, 4) Create sale invoice with line items, 5) Verify GST calculations, 6) Save as draft, 7) Send invoice, 8) Generate PDF, 9) Record partial payment, 10) Verify status = PARTIALLY_PAID, 11) Record remaining payment, 12) Verify status = PAID, 13) Create estimate → convert to invoice, 14) Test recurring invoice generation.
