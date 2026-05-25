## Context

List pages share a repeated shape: local `page`/`filters`/`loading` state, a `useEffect(() => fetchX(), [filters,page])` plus a second `useEffect(() => setPage(1), [filters])`, ad-hoc skeletons, and `Pagination` called without `total`/`limit`. This pattern is in ~43 files and is the source of ~84 `react-hooks/set-state-in-effect` lint errors. The Tasks pages render via the config-driven `ResponsiveTable` (`src/components/mobile/ResponsiveTable.js`, desktop table + mobile cards, `OverflowMenu` row actions); GST filings (`src/components/gst-filings/GstFilingsTable.js`) and Clients (`src/app/(shared)/app/clients/page.js`, master-detail) roll their own. No list has multi-select. All mutations are single-id (`PUT/DELETE /api/<resource>/[id]`); no bulk endpoint accepts an id array. Reusable primitives already exist: `Skeleton.js`, `EmptyState.js`, `Pagination.js` (with unused `total`/`limit`/`onLimitChange`), `ConfirmDialog.js`, `ExportButton.js` + `@/lib/export`, and `SidebarSection`'s `localStorage` persistence. RBAC gates (`tasks.edit`, `clients.edit`, etc.) and `forOrg` tenant scoping are established.

## Goals / Non-Goals

**Goals:** make list pages fast and consistent (shared query/loading/empty + accurate counts), add multi-select bulk actions (status, reassign, delete) + filter-respecting export, and make the sidebar navigable (search, favorites, recents, correct active state). Reduce the data-fetch lint debt on migrated pages.

**Non-Goals:** new domain features; rewriting all 43 list files in one phase (migrate high-traffic pages, leave the rest as mechanical follow-on); changing RBAC semantics; a full sidebar information-architecture redesign beyond search/favorites/recents and collapsing the category lists.

## Decisions

### 1. A `useListQuery` hook owns list state and resets page-on-filter internally
`useListQuery({ url, filters, pageSize })` returns `{ rows, total, totalPages, page, setPage, loading, error, refetch }`. It debounces, builds the query string, fetches, and — crucially — resets to page 1 when `filters` change *inside* the effect, so pages no longer need the separate `setPage(1)` effect. Migrated pages drop their bespoke fetch/page effects.
- **Why:** kills the duplicated effect pattern (and its lint errors) at the source, and standardizes loading/error/total handling. One place to get right.
- **Alternative considered:** a data library (React Query). Rejected — heavier dependency for a focused internal need; the hook is ~40 lines and matches existing fetch conventions.

### 2. Selection lives in `ResponsiveTable`; bulk actions in a shared action bar
Extend `ResponsiveTable` with optional `selectable`, `selectedKeys`, `onToggle`, `onToggleAll` (header + per-row checkbox; mobile card checkbox). A `BulkActionBar` (sticky, "N selected", action buttons + clear) renders when a selection exists. GST filings and Clients lists are migrated onto `ResponsiveTable` (or given the same selection affordance) so all three share one mechanism.
- **Why:** one selection implementation, consistent UX, and the Tasks pages already use `ResponsiveTable`.

### 3. Bulk mutations are explicit, RBAC-gated, org-scoped endpoints taking an id list
`POST /api/<resource>/bulk` with `{ ids: string[], action: 'status'|'reassign'|'delete', value? }`. Each enforces the same permission as the single-row action (`tasks.edit`/`tasks.delete`, `clients.edit`, …), filters ids to the caller's org via `forOrg`, performs the change in a transaction, and reuses existing cascade logic (e.g. the task delete cascade). Bounded batch size; returns a per-action count.
- **Why:** a dedicated bulk lane is auditable and safe; reusing the gates means no new authorization surface. Org-scoping prevents touching another tenant's rows even if an id is forged.
- **Trade-off:** "select all matching filter" (beyond the loaded page) is supported by passing the filter to the bulk endpoint rather than thousands of ids — same `where` builder as the list GET.

### 4. Filtered export is server-side and reuses the list `where` builder
Export respects the active filters across all pages (not just the loaded page) via a server endpoint per resource (following the existing `/api/clients/export`). The client `ExportButton` keeps working for current-page CSV/PDF; "export filtered" calls the server endpoint.
- **Why:** exporting only the visible page is a silent data-loss footgun for firms with >1 page of clients/filings.

### 5. Sidebar gets search, favorites, and recents — additively, localStorage-backed
Add a nav search box that filters the (already-built) section/link tree; a pin/favorite affordance writing to `localStorage` (mirroring `SidebarSection`'s persistence) surfaced as a "Favorites" group at top; and a "Recents" group from visited routes. Fix `SidebarLink` active matching to consider the query string so `?category=...` items highlight correctly. Long accounting category lists stay collapsible (already supported) and become searchable.
- **Why:** ~95 links is unusable cold; search + favorites + recents are the standard, low-risk fixes and need no backend. Active-state correctness is a small but visible bug fix.

### 6. Replace remaining `window.confirm()` with `ConfirmDialog`
Clients and the GST tables still use native `confirm()`; switch them to the branded dialog already adopted by Tasks.

## Risks / Trade-offs

- **Bulk delete is destructive** → gated by the existing delete permission, org-scoped, behind a `ConfirmDialog` showing the count; reuses the per-row cascade so referential cleanup matches single delete.
- **Cross-tenant id forging in bulk endpoints** → every bulk op filters ids through `forOrg`; ids outside the org are silently excluded and the response count reflects only affected rows; isolation tests cover it.
- **Big migration risk** → migrate high-traffic pages first behind the shared hook/components; leave the rest unchanged (no regression) as incremental follow-on. The hook is additive; un-migrated pages keep working.
- **Sidebar favorites/recents stored only per-browser** → acceptable (localStorage like the existing section state); not synced across devices, documented.
- **Lint debt only partly cleared** → migrated pages lose their `setPage(1)` effects; the remaining ~43-N files still carry the pattern until migrated. Net errors go down, not to zero, this phase.

## Migration Plan

1. Ship `useListQuery` + extend `ResponsiveTable` (selection) + `BulkActionBar`; no behavior change until pages adopt them.
2. Migrate Tasks (already on `ResponsiveTable`) — wire bulk status/reassign/delete + filtered export + the hook. Validate.
3. Migrate GST filings table and Clients list onto the shared selection + hook; add their bulk endpoints.
4. Sidebar search/favorites/recents + active-state fix (independent, can land in parallel).
5. Swap remaining `confirm()` for `ConfirmDialog`.
No schema change. Rollback = stop rendering the bulk bar / revert the sidebar additions; un-migrated pages are unaffected.

## Open Questions

- Bulk "select all matching filter" vs "select loaded page only" — support both? (Assumption: select-page by default with an optional "select all N matching" affordance that sends the filter, not ids.)
- Should favorites/recents ever sync server-side per user? (Assumption: no this phase — localStorage only, like existing sidebar state.)
- Which resources get bulk in this phase? (Assumption: Tasks, GST filings, Clients — the highest-volume lists; others follow later.)
