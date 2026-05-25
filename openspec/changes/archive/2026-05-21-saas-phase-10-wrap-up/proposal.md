## Why

Phases 7, 8, and 9 each archived with a small set of explicitly-deferred items — the shared infrastructure was built and verified, but a handful of mechanical call-site swaps and one missing settings page remained. The patterns are proven (each deferred item has a sibling that was migrated and shipped), the catalogs/endpoints/components already exist, and isolation tests are green. This phase finishes those items so no spec capability has a known implementation gap.

## What Changes

Ten concrete, low-risk completions across the three prior phases:

**From Phase 7 (productivity & UX polish):**
- GST filings table (`GstFilingsTable`) gets row selection + a `BulkActionBar` wired to the existing `/api/gst-filings/bulk` (status + delete).
- Clients list page (`(shared)/app/clients`) gets a selectable list mode with bulk reassign-BDM + bulk delete via `/api/clients/bulk`.
- Leads + Deals list pages adopt the shared `useListQuery` hook and standardized skeleton/empty states.

**From Phase 8 (practice operations):**
- A small AccountingClient management view so admins can set `AccountingClient.bdmId` (the API has accepted the field since Phase 8; only the UI surface was missing).

**From Phase 9 (notification preferences):**
- Swap the six remaining hand-paired `createNotification` + `sendXEmail` call sites to a single `notify(EVENT_KEY, …)` call: deadline-reminders cron, invoice/payment routes (4), leave + WFH, daily reports, document share/request (re-route through `notify` for client preference gating), GST filing FILED/OVERDUE transitions.

## Capabilities

### New Capabilities
<!-- None. This is a completion-only phase. -->

### Modified Capabilities
<!-- No requirement-level changes. The existing capabilities (filing-assignment, list-bulk-operations, unified-notification-dispatch) already specify the target behavior; this phase finishes the implementation against them. No delta spec files are needed. -->

## Impact

- **No schema changes, no new APIs, no new external services.** Every endpoint and library used by this phase already shipped in Phases 7/8/9.
- **Files touched** (≈ 15):
  - Phase-7 group: `src/components/gst-filings/GstFilingsTable.js`, `src/app/(shared)/app/clients/page.js`, `src/app/(shared)/app/leads/page.js`, `src/app/(shared)/app/deals/page.js`.
  - Phase-8 group: new `src/app/(admin)/admin/accounting-clients/manage/page.js` (or similar) + a sidebar link.
  - Phase-9 group: `src/app/api/cron/deadline-reminders/route.js`, `src/app/api/billing/route.js`, `src/app/api/invoices/route.js`, `src/app/api/invoices/[id]/send/route.js`, `src/app/api/billing/[id]/payment/route.js`, `src/app/api/leave-requests/route.js` + `[id]/route.js`, `src/app/api/wfh-requests/route.js` + `[id]/route.js`, `src/app/api/reports/route.js` + `[id]/route.js`, `src/app/api/clients/[id]/documents/route.js`, `src/app/api/document-requests/route.js`, `src/app/api/gst-filings/[id]/route.js`.
- **Verification** stays the same shape as prior phases: build + lint (no new errors) + both isolation tests green.
- **Wire shapes unchanged** on the notify migrations (DB rows, email subjects, WhatsApp payloads) — only the routing changes.
- **Rollback** = revert each call site to its hand-paired form; the new code from Phases 7–9 keeps working unchanged.
