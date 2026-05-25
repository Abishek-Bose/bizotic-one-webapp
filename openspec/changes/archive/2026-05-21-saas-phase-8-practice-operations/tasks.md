## 1. Schema

- [x] 1.1 Add `GstFilingEntry.assignedToId String?` + relation to `User` (`onDelete: SetNull`) + `@@index([organizationId, assignedToId])`
- [x] 1.2 Add `AccountingClient.bdmId String?` + relation to `User` (`onDelete: SetNull`) + `@@index([organizationId, bdmId])`
- [x] 1.3 Add the matching back-relations on `User` (e.g. `assignedFilings GstFilingEntry[]`, `accountingClientsAsBdm AccountingClient[]`)
- [x] 1.4 `db push` + `generate`; restart dev server

## 2. Backfill

- [x] 2.1 `scripts/backfill_filing_assignees.js` (CommonJS, dotenv + PrismaNeon) — for every client-linked filing where `assignedToId IS NULL`, set `assignedToId = client.bdmId` when not null. Idempotent; log counts per org. Pause before running against live Neon.

## 3. RBAC

- [x] 3.1 Add `analytics.view_team` (defaults `['admin', 'sub-admin', 'bdm', 'team_leader']`) and `analytics.view_all` (defaults `['admin', 'sub-admin', 'bdm']`) to `PERMISSION_CATALOG` in `src/lib/permissions.js`
- [x] 3.2 Re-run idempotent `seedRbac()` so existing orgs pick up the new keys (`src/lib/rbac.js`)

## 4. Analytics endpoints

- [x] 4.1 `GET /api/analytics/practice-ops` — single payload `{ kpis, workload }` where `workload` is per-staff `{ userId, name, filingsOverdue, filingsDueThisWeek, filingsPending, tasksOverdue, tasksDueThisWeek }`; computed via `groupBy` (no per-user loop). Falls back to `client.bdmId` for filings whose `assignedToId IS NULL`. Org-scoped via `forOrg`. Gated by `analytics.view_team`
- [x] 4.2 `GET /api/analytics/deadline-heatmap?weeks=8` — `[{ date, taskCount, filingCount, overdueCount }]` for the next N weeks across `Task.deadline` and `GstFilingEntry.dueDate`. Org-scoped. Gated by `analytics.view_team`
- [x] 4.3 `GET /api/analytics/clients-at-risk?limit=20` — top clients by weighted score `(overdueFilings × W1) + (overdueTasks × W2) + (overdueInvoiceAmount × W3)`; returns the components alongside the score. Org-scoped. Gated by `analytics.view_team`

## 5. Filing assignment in the GST list + bulk

- [x] 5.1 Extend `GET /api/gst-filings/route.js` to accept `?assignedToId=`, include `assignedTo` (and fallback `client.bdm`) in the select
- [x] 5.2 Extend `PUT /api/gst-filings/[id]/route.js` to accept `assignedToId` on update (validate the user belongs to the org)
- [x] 5.3 Extend the Phase-7 `/api/gst-filings/bulk` route with a `reassign` action `{ ids, action: 'reassign', value: userId }` (mirrors the tasks bulk reassign; org-scoped; ignores foreign ids)
- [x] 5.4 Add an "Assignee" column to `src/components/gst-filings/GstFilingsTable.js` showing the effective owner (assignee → client BDM → "Unassigned") with an inline `<select>` to change it
- [ ] 5.5 Add an "Assign BDM" field to the accounting-client form/page so `AccountingClient.bdmId` is editable

## 6. Practice Operations dashboard page

- [x] 6.1 New page `src/app/(admin)/admin/dashboard/practice-ops/page.js` composed from `DashboardGridLayout` + `PageHeader` + `DateRangePicker` + `ExportDropdown` (matches the other admin sub-dashboards)
- [x] 6.2 KPI strip via `KpiStatCard` from the `/api/analytics/practice-ops` payload
- [x] 6.3 Team workload table via `DataTableCard` from the workload payload — columns: Staff, Filings Overdue (red badge), Filings Due This Week, Filings Pending, Tasks Overdue, Tasks Due This Week
- [x] 6.4 New `DeadlineHeatmap` component (`src/components/dashboard/widgets/DeadlineHeatmap.js`) — Tailwind grid of day cells, colour by load with red overlay for overdue density
- [x] 6.5 Clients-at-risk table via `DataTableCard` from `/api/analytics/clients-at-risk` — show client, BDM, the component counts, and the score
- [x] 6.6 Add a 9th "Practice Ops" link as a child of the admin Dashboard nav group in `src/components/Sidebar.js` (with the new `analytics.view_team` permission)

## 7. Verification

- [x] 7.1 `npm run build` passes; `npm run lint` introduces no new errors
- [x] 7.2 Re-run `scripts/test_tenant_isolation.js` and `scripts/test_portal_isolation.js` — still green
- [x] 7.3 Backfill: dry run on a seeded test org; confirm client-linked filings receive `assignedToId = client.bdmId`; re-run is a no-op
- [x] 7.4 Filing assignment: assigning one filing persists and shows in the list; bulk reassign updates only org-scoped rows
- [x] 7.5 Dashboard: KPIs + workload + heatmap + at-risk all render org-scoped; permission-blocked user gets 403; workload endpoint executes a bounded number of queries (spot-check query count)
- [x] 7.6 Confirm no AI/payment paths were touched (Phase 4/6 lanes unaffected)
