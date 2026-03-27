# Phase 4 — Core Billing API Routes + Utilities

**Status:** COMPLETE
**Goal:** All backend billing logic — utility libs, payment/expense APIs, recurring invoices

## Completed Tasks

### 4.1 roleGuard utility — DONE
- `src/lib/roleGuard.js` — `withRoles(allowedRoles, handler)` wrapper

### 4.2 GST calculation utility — DONE
- `src/lib/gst.js` — `calcItemTax()` and `calcInvoiceTotals()` with with/without tax toggle, CGST/SGST split, IGST, round-off

### 4.3 Invoice number generator — DONE
- `src/lib/invoiceNumber.js` — Format: BZ/25-26/001, per document type prefix, financial year aware

### 4.4 Payment recording on invoice — DONE
- `src/app/api/billing/[id]/payment/route.js` — POST payment, auto-recalc invoice status (PAID/PARTIALLY_PAID), receipt number generation, balance check

### 4.5 Payments API — DONE
- `src/app/api/payments/route.js` — GET (filter by direction, client, date range) + POST (standalone payment-in/out)
- `src/app/api/payments/[id]/route.js` — GET / PUT / DELETE, recalcs invoice status on delete

### 4.6 Expenses API — DONE
- `src/app/api/expenses/route.js` — GET (filter by category, user, date) + POST
- `src/app/api/expenses/[id]/route.js` — GET / PUT / DELETE, owner or admin access

### 4.7 Recurring invoice API — DONE
- `src/app/api/billing/recurring/route.js` — GET list, POST create, PUT toggle/update (admin only)

### 4.8 Recurring invoice cron — DONE
- `src/app/api/cron/generate-recurring/route.js` — Clones invoices with line items, calculates next date, preserves due date gap

### 4.9 Extend deadline-reminders cron — DONE
- `src/app/api/cron/deadline-reminders/route.js` — Added overdue invoice detection, marks OVERDUE status, notifies admins + BDM
