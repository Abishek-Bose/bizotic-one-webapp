## Why

The product is now feature-complete enough to sell, but day-to-day use is slow and inconsistent, and the UI is overwhelming. The audit found: a sidebar with ~95 links for admins (huge `?category=...` submenus) and no search/favorites/recents; **no list page has multi-select or bulk actions** — staff change status, reassign, and export one row at a time across hundreds of GST clients; loading/empty states are hand-rolled differently on every page; pagination never shows "X of Z" or a page-size picker even though the component supports it; and a 43-file `useEffect(fetchX)` + `setPage(1)` pattern produces ~84 lint errors and double-fetches. This phase is the "far more user-friendly / far better" track the customer asked for — it makes the app fast and pleasant for a firm managing many clients, without adding new domain features.

## What Changes

- **Shared list-query foundation**: a `useListQuery` hook that owns page / filters / debounced search / loading / total, and resets the page on filter change *internally* — eliminating the duplicated `setPage(1)` effects and the lint debt on migrated pages.
- **Consistent loading & empty states**: migrated list pages use the shared `SkeletonTable` + `EmptyState`; `Pagination` is fed `total`/`limit` so it shows "Showing X–Y of Z" and a page-size selector.
- **Bulk operations**: `ResponsiveTable` gains a selection column + a sticky "N selected" action bar; staff can bulk **change status**, **reassign**, and **delete** (and bulk-export the filtered set) on Tasks, GST filings, and Clients, backed by new RBAC-gated bulk endpoints.
- **Filtered export**: export respects the active filters across all pages (server-side), not just the current page.
- **Sidebar simplification**: a nav **search/filter box**, **pinned favorites**, and **recents** (localStorage-backed), plus query-string-aware active highlighting so `?category=...` items highlight correctly. Long accounting category lists become collapsible/searchable rather than always-expanded.
- **Polish**: replace the remaining `window.confirm()` calls (clients, GST filings tables) with the branded `ConfirmDialog`.

## Capabilities

### New Capabilities
- `list-experience`: consistent list-page behavior — shared query/loading state, standardized skeleton + empty states, accurate pagination counts, and filter-respecting export.
- `list-bulk-operations`: multi-select on list rows with bulk status-change, reassign, and delete, gated by the same permissions as the single-row actions and scoped to the caller's organization.
- `sidebar-navigation`: a searchable, personalizable sidebar (search box, pinned favorites, recents) with correct active-state highlighting.

### Modified Capabilities
<!-- No requirement-level change to an existing openspec/specs/ capability; this is additive UX behavior. -->

## Impact

- **Components**: `src/components/mobile/ResponsiveTable.js` (add selection), `src/components/Sidebar.js` (search/favorites/recents/active-state), `src/components/Pagination.js` (already supports total/limit — just pass them), new `src/hooks/useListQuery.js`, new bulk-action-bar component. Adopt `ConfirmDialog`/`EmptyState`/`SkeletonTable` where missing.
- **List pages migrated**: Tasks (admin + role variants), Clients, Leads, Deals, GST filings table (`GstFilingsTable`), and billing lists incrementally. Not all 43 files at once — high-traffic pages first; the hook makes the rest a mechanical follow-on.
- **APIs**: new bulk endpoints — `POST /api/tasks/bulk`, `POST /api/gst-filings/bulk`, `POST /api/clients/bulk` (`{ ids, action, value }`), reusing existing RBAC gates and the `tasks/[id]` cascade logic; filtered-export endpoints following the existing `/api/clients/export` precedent.
- **No schema migration** and **no new external services**. Tenant scoping via `forOrg` throughout.
