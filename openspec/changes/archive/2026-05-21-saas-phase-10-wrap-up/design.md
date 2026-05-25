## Context

Three archived phases each carried a small deferred set: Phase 7 left GST/clients/leads/deals bulk-UI wiring (4.2/4.3/4.4) because the flagship Tasks page was enough to verify the pattern; Phase 8 left the AccountingClient BDM picker (5.5) because no AccountingClient management page existed yet; Phase 9 left 6 mechanical `notify()` call-site swaps after migrating the 3 flagship sites end-to-end. All necessary infrastructure shipped in those phases — bulk APIs (`/api/tasks/bulk`, `/api/gst-filings/bulk`, `/api/clients/bulk`), the `useListQuery` hook + `ResponsiveTable` selection + `BulkActionBar`, the `AccountingClient.bdmId` field + API support, the `notificationEvents` catalog + `notify()` dispatcher.

## Goals / Non-Goals

**Goals:** finish every deferred item from Phases 7/8/9 so no archived capability has a known implementation gap; keep behaviour identical to the existing migrated siblings; one build + lint + isolation pass at the end.

**Non-Goals:** any new capability, any new external service, any schema change, any new endpoint, redesigning the migrated UIs, or changing wire shapes.

## Decisions

### 1. No new spec capabilities or requirements — this is implementation completion
The existing specs (`list-bulk-operations`, `list-experience`, `filing-assignment`, `unified-notification-dispatch`) already require the target behavior. There is nothing new to specify; the work is finishing the implementation against the already-archived requirements. The proposal lists no new or modified capabilities, and no delta spec files are created.
- **Why:** OpenSpec deltas describe requirement changes. Adding a synthetic capability for "finish the work" would clutter the spec catalog with no semantic value.

### 2. Mirror the flagship pattern exactly — no reinvention
- GST filings bulk UI mirrors the Tasks bulk UI shipped in Phase 7 (`ResponsiveTable selectable` + `BulkActionBar` + `ConfirmDialog`).
- Clients bulk UI adds a "list mode" toggle (selectable rows for bulk actions) that preserves the existing master-detail single-select UX as the default.
- Leads + Deals adopt `useListQuery` the same way Tasks did, dropping their `setPage(1)` effects.
- AccountingClient management view is a thin admin-only list page (`/admin/accounting-clients/manage`) that reuses `ResponsiveTable` + inline BDM picker — same shape as the GstFilingsTable assignee column from Phase 8.
- Notify swaps follow the exact 3-flagship pattern: `import { notify } from '@/lib/notify'`, replace `createNotification(...) + sendXEmail(...)` with one `notify({ scope, recipientId, organizationId, event, context })`.
- **Why:** the patterns shipped in Phases 7/8/9 are already tested and reviewed. Diverging adds risk without benefit.

### 3. Migrate the notify call sites in three small batches
- Batch A: `notifyPortal` re-routes (document share/request, GST filing transition). Smallest blast radius — single change per route, no `createNotification`/`sendXEmail` pair to disentangle.
- Batch B: simple staff-side swaps (deadline cron, leave + WFH, daily reports). Each is a paired call already; replace with `notify()`.
- Batch C: invoice/payment (4 sites). The riskiest of the three because it interleaves with the existing payment/PDF flows; do last with a build check.
- **Why:** smaller batches make a regression easier to attribute; build runs between batches give an early signal.

### 4. AccountingClient management is admin-only for the MVP
The new page lives under `/admin/accounting-clients/manage` (not `(shared)/app/*`), matching where the existing `/admin/accounting-clients` already sits. Scope is admin-only; a follow-up could widen to BDM.

## Risks / Trade-offs

- **Clients page is master-detail today** → introduce list mode as an opt-in (e.g. via a "Bulk" button that flips into multi-select), not a redesign. Single-client detail stays the primary UX.
- **Leads/Deals list pages may have complex local state** → if `useListQuery` doesn't slot in cleanly, fall back to the during-render `setPage(1)` reset shipped on the Tasks page in Phase 7. Net lint count must not increase.
- **Notify swaps changing wire shape** → each swap is verified by spot-checking the catalog entry produces the same email subject + in-app row as the original hand-paired call.
- **No incremental risk to AI/payment/portal lanes** → none of those code paths are touched.

## Migration Plan

1. Phase-7 backlog: GST filings bulk UI → Clients bulk UI → Leads/Deals `useListQuery`.
2. Phase-8 backlog: AccountingClient management page + sidebar link.
3. Phase-9 backlog: Batch A (notifyPortal re-routes) → Batch B (staff-side simple) → Batch C (invoice/payment).
4. Build + lint + both isolation tests, in that order.

Rollback = revert each call site / hide the AccountingClient page / drop the new sidebar entries. No data effect.

## Open Questions

- Should the AccountingClient management page be a full CRUD page or just a BDM picker on the existing list? (Assumption: list with editable BDM column + a sidebar link; CRUD beyond BDM is parked.)
- Should the Clients page list mode be enabled by default or behind a toggle? (Assumption: behind a "Bulk select" toggle — preserves the master-detail default which most users will keep.)
