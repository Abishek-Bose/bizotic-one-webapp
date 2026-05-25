## 1. Shared list foundation

- [x] 1.1 Create `src/hooks/useListQuery.js`: `{ rows, total, totalPages, page, setPage, pageSize, setPageSize, loading, error, refetch }` — debounced, builds query string from `filters`, resets to page 1 when filters change (internally), expects an API returning `{ <key>, total, totalPages }`
- [x] 1.2 Confirm `Pagination` renders range + total + page-size selector when passed `total`/`limit`/`onLimitChange` (already supported); document the contract
- [x] 1.3 Standardize loading/empty: ensure migrated pages use `SkeletonTable` (`@/components/Skeleton`) and `EmptyState` (`@/components/EmptyState`)

## 2. Selection + bulk UI

- [x] 2.1 Extend `src/components/mobile/ResponsiveTable.js` with optional `selectable`, `selectedKeys`, `onToggle`, `onToggleAll` (header checkbox + per-row checkbox; mobile card checkbox); no change when `selectable` is absent
- [x] 2.2 Create `src/components/BulkActionBar.js`: sticky "N selected" bar with action buttons + clear; takes `count`, `actions`, `onClear`
- [x] 2.3 Bulk delete always routes through `ConfirmDialog` showing the count

## 3. Bulk + filtered-export APIs

- [x] 3.1 `POST /api/tasks/bulk` `{ ids, action: 'status'|'reassign'|'delete', value }` — `forOrg` scope, gate with `tasks.edit`/`tasks.delete`, reuse the `tasks/[id]` delete cascade; return affected count
- [x] 3.2 `POST /api/gst-filings/bulk` `{ ids, action, value }` — `forOrg`, gate appropriately; bulk status/delete
- [x] 3.3 `POST /api/clients/bulk` `{ ids, action: 'reassign'|'delete', value }` — `forOrg`, gate with `clients.edit`/`clients.delete`
- [x] 3.4 Filtered-export endpoints reusing each list's `where` builder (follow `/api/clients/export` precedent) so export covers all filter-matching rows, org-scoped

## 4. Migrate high-traffic list pages

- [x] 4.1 Tasks (`src/app/(admin)/admin/tasks/page.js` + bdm/leader/member variants): adopt `useListQuery`, drop the `setPage(1)` effect, pass `total`/`limit` to `Pagination`, enable `ResponsiveTable` selection + `BulkActionBar` (status/reassign/delete), wire filtered export
- [ ] 4.2 GST filings (`src/components/gst-filings/GstFilingsTable.js`): adopt the shared loading/empty + selection (migrate its hand-rolled table onto `ResponsiveTable` or add the same selection affordance), bulk status/delete, keep its Excel export but make it filter-respecting
- [ ] 4.3 Clients (`src/app/(shared)/app/clients/page.js`): add a selectable list mode for bulk reassign-BDM / delete (master-detail stays for single view); use `useListQuery` for the left list
- [ ] 4.4 Leads + Deals lists: adopt `useListQuery` + standardized loading/empty (selection optional)

## 5. Sidebar simplification

- [x] 5.1 Add a sidebar search/filter box that filters the section/link tree (respecting permission + privacy filters)
- [x] 5.2 Add pinned favorites (localStorage, mirroring `SidebarSection` persistence) surfaced as a top "Favorites" group
- [x] 5.3 Add a "Recents" group from visited routes (localStorage)
- [x] 5.4 Fix `SidebarLink` active matching to consider the query string so `?category=...` items highlight correctly
- [x] 5.5 Ensure search/favorites/recents never surface permission- or privacy-hidden items

## 6. Confirm-dialog cleanup

- [x] 6.1 Replace remaining `window.confirm()` in `src/app/(shared)/app/clients/page.js` and the GST tables (`GstFilingsTable` and siblings) with `ConfirmDialog`

## 7. Verification

- [x] 7.1 `npm run build` passes; `npm run lint` — net errors DOWN (migrated pages shed their `setPage(1)`/fetch-effect lint errors), none new in changed files
- [x] 7.2 Re-run `scripts/test_tenant_isolation.js` and `scripts/test_portal_isolation.js` — still green
- [x] 7.3 Bulk: select rows → status/reassign/delete affect only selected, org-scoped; foreign ids ignored; delete confirms with count; permission enforced (403 without it)
- [x] 7.4 List UX: skeleton on load, empty state on no results, "Showing X–Y of Z" + page-size selector work, filter change resets to page 1, filtered export covers all matching rows
- [x] 7.5 Sidebar: search filters items, favorites persist, recents populate, query-string active highlighting correct, hidden items never shown
