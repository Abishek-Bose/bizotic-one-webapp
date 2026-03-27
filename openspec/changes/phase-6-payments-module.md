# Phase 6 — Payments Module

**Status:** NOT STARTED
**Goal:** Payment-In and Payment-Out recording UI (Screenshot 8)

## Non-goals

- No auto-reconciliation with bank statements
- No split payments across multiple invoices in one transaction

## What exists

- Payment model in schema (with direction: PAYMENT_IN / PAYMENT_OUT)
- No dedicated payments API yet (created in Phase 4)
- No payment UI components

## Dependencies

- Phase 4 tasks 4.5 (Payments API) must be complete before this phase

## Tasks

### 6.1 Create Payment-In page
- **Status:** TODO
- **Files:** `src/app/(admin)/admin/billing/payment-in/page.js`
- **Details:** List of incoming payments with filters (date range, client, payment mode). Summary cards. Table: Date, Receipt No, Party Name, Mode, Amount.

### 6.2 Create Payment-Out page
- **Status:** TODO
- **Files:** `src/app/(admin)/admin/billing/payment-out/page.js`
- **Details:** List of outgoing payments with same filter pattern.

### 6.3 Create PaymentModal component
- **Status:** TODO
- **Files:** `src/components/billing/PaymentModal.js`
- **Details:** Modal form: Search party by Name/Phone, Receipt No (auto-generated), Date picker, Payment Type dropdown (Cash/UPI/Bank/Cheque), "+ Add Payment Type", ADD DESCRIPTION textarea, camera icon (attachment upload via Cloudinary), Paid amount field. Buttons: Share dropdown + Save. Match Screenshot 8.

### 6.4 Replicate for BDM
- **Status:** TODO
- **Files:** `src/app/(bdm)/bdm/billing/payment-in/page.js`, `src/app/(bdm)/bdm/billing/payment-out/page.js`
- **Details:** Same layout, scoped to BDM's own clients.
