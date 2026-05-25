## Why

Partners running a CA practice today can't see, at a glance, who is doing what and where the firm is exposed. The 8 existing admin dashboards split by *sales lens* (deals, leads, revenue, growth) and a generic project tab — but **none combine per-executive filing workload, a deadline heatmap, and clients at risk**. The audit also surfaced a structural blocker: `GstFilingEntry` has **no assignee FK** today, so "filings per staff member" is uncomputable beyond a coarse `Client.bdmId` proxy. This phase fixes that with a small additive migration and ships the partner-facing operations view on top of it.

## What Changes

- **Filing assignment**: every GST filing can have an explicit owner (a staff user). Schema gains `GstFilingEntry.assignedToId` and `AccountingClient.bdmId`; the GST filings list shows / lets staff change the assignee; client-linked filings backfill their assignee from `Client.bdmId` on first save.
- **Practice Operations dashboard**: a new `/admin/dashboard/practice-ops` page composed from the established widget kit (`DashboardGridLayout`, `KpiStatCard`, `DateRangePicker`, `ExportDropdown`) with four sections:
  1. **KPI strip** — total filings overdue, due-this-week, pending; tasks overdue, due-this-week.
  2. **Team workload table** — per-staff `{filingsOverdue, filingsDueThisWeek, filingsPending, tasksOverdue, tasksDueThisWeek}` from a single `groupBy` (no N+1).
  3. **Deadline heatmap** — next 8 weeks, day-by-day count of due tasks + filings (colour-coded by load + overdue density).
  4. **Top 10 clients at risk** — weighted sum of overdue filings + overdue tasks + overdue-invoice amount.
- **New analytics endpoints**: `/api/analytics/practice-ops` (team workload), `/api/analytics/deadline-heatmap` (date-bucketed), `/api/analytics/clients-at-risk` (weighted risk score). All org-scoped via `forOrg`.
- **RBAC**: new `analytics.view_team` (defaults `admin/sub-admin/bdm/team_leader`) and `analytics.view_all` (defaults `admin/sub-admin/bdm`) permissions, seeded via the existing `seedRbac()`. Endpoints + page gate on these instead of a hard `isAdmin` check, so the dashboard can later widen to BDM/leader without a backend change.
- **Sidebar**: a 9th "Practice Ops" link under the admin Dashboard group.

## Capabilities

### New Capabilities
- `filing-assignment`: GST filings carry an explicit staff owner; staff can assign/reassign filings; accounting clients gain a BDM owner field so their filings can be attributed.
- `practice-operations-dashboard`: a partner-facing operations view that surfaces per-staff filing/task workload, an upcoming-deadline heatmap, and clients at risk — gated by an analytics permission so it can extend beyond admin without code changes.

### Modified Capabilities
<!-- No requirement-level change to existing openspec/specs/ capabilities; this is additive net-new behavior. -->

## Impact

- **Schema** (`prisma/schema.prisma`): two additive nullable columns + relations: `GstFilingEntry.assignedToId String?` (→ User) and `AccountingClient.bdmId String?` (→ User), plus `@@index` on each. Additive `db push` + `generate`, no destructive migration. Optional one-time backfill: for each existing client-linked filing without an `assignedToId`, copy `client.bdmId`.
- **APIs**: 3 new analytics endpoints; the existing `/api/gst-filings/route.js` + `[id]/route.js` gain support for the `assignedToId` field on create/update and `?assignedToId=` filter on list; the bulk endpoint (`/api/gst-filings/bulk` from Phase 7) gains a `reassign` action.
- **UI**: new `/admin/dashboard/practice-ops` page + 1 sidebar link; an "Assignee" column + assign-dropdown in `GstFilingsTable.js`; the page reuses `DeadlineAlerts` extended to accept filings.
- **RBAC**: 2 new permission keys in `src/lib/permissions.js` + idempotent re-seed; the seven existing `/api/analytics/*` routes can optionally migrate to `analytics.view_all` (out of scope for this phase to keep blast radius small).
- **No new external services.** No destructive migration. Tenant scoping via `forOrg` throughout.
