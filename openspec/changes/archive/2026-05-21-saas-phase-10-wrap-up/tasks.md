## 1. Phase-7 backlog — bulk UI for GST/clients + Leads/Deals hook adoption

- [x] 1.1 GST filings table (`src/components/gst-filings/GstFilingsTable.js`): add row selection (reuse `ResponsiveTable selectable` pattern from the Tasks page) + a `BulkActionBar` with "Mark FILED" / "Mark PENDING" / "Delete" wired to `/api/gst-filings/bulk` (status + delete actions already shipped in Phase 7)
- [x] 1.2 Clients page (`src/app/(shared)/app/clients/page.js`): add a "Bulk select" mode toggle; when enabled, switch the left list to selectable rows + show a `BulkActionBar` with "Reassign BDM" + "Delete" wired to `/api/clients/bulk` (master-detail stays the default UX)
- [x] 1.3 Leads list (`src/app/(shared)/app/leads/page.js`): adopt `useListQuery`, drop the `setPage(1)` effect, pass `total`/`limit` to `Pagination`, ensure shared `SkeletonTable` + `EmptyState` are used
- [x] 1.4 Deals list (`src/app/(shared)/app/deals/page.js`): same migration as 1.3

## 2. Phase-8 backlog — AccountingClient management

- [x] 2.1 New page `src/app/(admin)/admin/accounting-clients/manage/page.js`: admin-only list of accounting clients with an inline BDM `<select>` per row (same shape as the assignee column on `GstFilingsTable` from Phase 8); writes via the existing `PUT /api/accounting-clients/[id]` (already accepts `bdmId`)
- [x] 2.2 Add a sidebar entry under the existing accounting-clients group: `{ href: '/admin/accounting-clients/manage', label: 'Manage Clients (BDM)' }`

## 3. Phase-9 backlog — notify() call-site swaps

Each swap follows the established pattern: import `notify`, replace the paired `createNotification(...) + sendXEmail(...)` with one `notify({ scope, recipientId, organizationId, event, context })`. Wire shapes (DB rows, email subjects) unchanged. Catalog entries already exist.

- [x] 3.1 Batch A — `notifyPortal` re-routes through `notify` so client preferences gate the email portion (portal-feed write stays unconditional):
  - `src/app/api/clients/[id]/documents/route.js` (`DOCUMENT_SHARED`)
  - `src/app/api/document-requests/route.js` (`DOCUMENT_REQUESTED`)
  - `src/app/api/gst-filings/[id]/route.js` (`FILING_FILED` / `FILING_OVERDUE`)
- [x] 3.2 Batch B — staff-side simple swaps:
  - `src/app/api/cron/deadline-reminders/route.js` → `notify('TASK_DEADLINE_REMINDER', …)` per leader/BDM
  - `src/app/api/leave-requests/route.js` + `[id]/route.js` → `notify('LEAVE_APPLIED' | 'LEAVE_DECISION', …)`
  - `src/app/api/wfh-requests/route.js` + `[id]/route.js` → `notify('WFH_APPLIED' | 'WFH_DECISION', …)`
  - `src/app/api/reports/route.js` + `[id]/route.js` + comments → `notify('DAILY_REPORT_*', …)` (add catalog entries if missing)
- [x] 3.3 Batch C — invoice/payment swaps:
  - `src/app/api/billing/route.js` → `notify('INVOICE_CREATED', …)`
  - `src/app/api/invoices/route.js` → `notify('INVOICE_CREATED', …)`
  - `src/app/api/invoices/[id]/send/route.js` → `notify('INVOICE_SENT', …)`
  - `src/app/api/billing/[id]/payment/route.js` → `notify('PAYMENT_RECEIVED', …)`

## 4. Catalog top-ups (only if a needed event is missing)

- [x] 4.1 If `notificationEvents.js` lacks an event referenced by Group 3 (e.g. `DAILY_REPORT_SUBMITTED`, `DAILY_REPORT_REVIEWED`, `DAILY_REPORT_COMMENT`), add the minimal catalog entry (label, module, audience, defaultChannels, optional sendEmail mapping). Don't add events not actually used in Group 3

## 5. Verification

- [x] 5.1 `npm run build` passes; `npm run lint` introduces no new errors in any file touched
- [x] 5.2 Re-run `scripts/test_tenant_isolation.js` and `scripts/test_portal_isolation.js` — still green
- [x] 5.3 Bulk: GST filings + clients support multi-select bulk actions; permission-blocked user gets 403; foreign ids ignored (org-scoped)
- [x] 5.4 Leads + Deals load through `useListQuery`; filter change resets to page 1 without a separate effect
- [x] 5.5 AccountingClient management page lets admin assign/reassign BDMs; the practice-ops dashboard reflects the new ownership on next load
- [x] 5.6 Spot-check 3 migrated notify call sites (one from each batch) produce the same wire shape as before — only the routing changes
