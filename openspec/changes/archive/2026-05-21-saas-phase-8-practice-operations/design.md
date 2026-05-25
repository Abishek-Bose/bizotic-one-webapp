## Context

Eight admin dashboards exist (`/admin/dashboard/{sales-overview,executive,deals,leads,project,revenue-summary,growth}` + the main one) built on a consistent widget kit under `src/components/dashboard/widgets/*` — `DashboardGridLayout`, `KpiStatCard`, `RevenueTrendChart`, `PipelineStagesChart`, `DonutBreakdown`, `DataTableCard`, `DateRangePicker`, `ExportDropdown`. Seven analytics endpoints live under `src/app/api/analytics/*`, all gated with `isAdmin(user)` + `forOrg`; the closest existing per-user shape is `executive-performance` (which has an N+1 user-loop). `Task` carries `teamLeaderId` (the assignee), `deadline`, and a free-string `status`. `Client` carries `bdmId` (the assigned BDM). `GstFilingEntry` carries `dueDate`, a 4-value `status` enum, and links to either `Client` or `AccountingClient` — but **no assignee FK on the filing itself**, and `AccountingClient` has no BDM either. `recharts ^3.8.0` is the chart lib. RBAC has `reports.view_team` / `reports.view_all` (for the Reports module) but no `analytics.*` namespace.

## Goals / Non-Goals

**Goals:** make per-staff filing workload computable (small additive schema change + assign UI), and ship a partner-facing operations view that combines team workload + a deadline heatmap + clients at risk — built on the existing widget kit and gated by a new analytics permission.

**Non-Goals:** redesigning the existing 8 dashboards, migrating the other 7 analytics endpoints to the new RBAC keys, building a full filing assignment workflow (notifications, escalations, SLAs), or rendering the new page outside the admin role this phase.

## Decisions

### 1. Add a real assignee on filings — don't paper over it with the `Client.bdmId` proxy
`GstFilingEntry.assignedToId String?` (relation to `User`, `onDelete: SetNull`) becomes the canonical owner. For client-linked filings without an explicit assignee, the **list endpoint** falls back to `client.bdmId` at read time so existing data shows owners on day one. A one-time backfill script copies `client.bdmId → assignedToId` for client-linked filings where `assignedToId IS NULL`, so subsequent reassigns persist instead of always falling back. `AccountingClient.bdmId String?` is added in the same change so accounting-only filings can have a BDM too.
- **Why:** the audit confirmed there is no usable owner today for accounting-linked filings and only an indirect one for client-linked. The per-staff dashboard requires a real assignee; an explicit FK is the only honest fix, and it's a tiny additive migration.
- **Trade-off:** two new FKs to maintain. Mitigated by making them nullable + indexed and reusing the existing `forOrg` scoping (the relations don't change tenancy).

### 2. A single `groupBy` analytics endpoint per dashboard section — no N+1
`/api/analytics/practice-ops` returns the full team workload payload in **one** request: a `Prisma.$queryRaw` (or `groupBy`) per resource, then merged in JS. Mirrors the response shape of `executive-performance` but **fixes its per-user loop** — that endpoint is the cautionary model, not the template. `/api/analytics/deadline-heatmap` returns one row per day for the next N weeks across the union of tasks + filings. `/api/analytics/clients-at-risk` returns the top 20 clients ranked by a weighted overdue score.
- **Why:** the dashboard does 3 queries per visit, not 3×staff. At a 50-person firm that's a 50× win on the workload section.

### 3. Reuse the existing dashboard widget kit verbatim
The new page composes `DashboardGridLayout` + `PageHeader` + `DateRangePicker` + `ExportDropdown` + `KpiStatCard` + `DataTableCard` exactly like `dashboard/executive/page.js`. The heatmap is the one net-new widget (no precedent in the kit) — built as a simple Tailwind grid of day cells rather than pulling in a heatmap library; colour-coded by total load with a red overlay for overdue density.
- **Why:** consistency over novelty. The 8 existing admin sub-dashboards all use this scaffold; a 9th that doesn't would feel grafted.
- **Alternative considered:** custom layout per section. Rejected — diverges from the established admin-dashboard look.

### 4. Gate by a new `analytics.*` permission namespace, default admin-only
Add `analytics.view_team` (defaults `['admin', 'sub-admin', 'bdm', 'team_leader']`) and `analytics.view_all` (defaults `['admin', 'sub-admin', 'bdm']`) to `PERMISSION_CATALOG` and re-seed via the idempotent `seedRbac()`. The new endpoints + page check `userHasPermission(user, 'analytics.view_team')`. Existing seven analytics endpoints stay on `isAdmin` for now (out of scope to migrate).
- **Why:** a dedicated namespace avoids overloading `reports.*` (which already has different defaults), and lets a partner open the page to a BDM or team-leader without code change.

### 5. Assignment UI: a column in the GST filings list + a bulk reassign action
`GstFilingsTable` gains an "Assignee" column with an inline `<select>` of staff. The Phase-7 bulk endpoint (`/api/gst-filings/bulk`) gains a `reassign` action mirroring the tasks bulk reassign. No standalone "assign filing" page — assignment is a property edit, not a workflow.
- **Why:** matches how task reassign already works; reuses the bulk infrastructure shipped in Phase 7.

### 6. Page lives under `/admin/dashboard/practice-ops` for the MVP
Mirrors where the other 8 dashboards sit. The "Practice Ops" link goes into the admin sidebar's Dashboard child list as the 9th item. Per CLAUDE.md, `(shared)/app/*` is preferred for cross-role features, but **every** existing dashboard sub-page lives under `(admin)` — moving the new page to `(shared)` would require precedent-setting per-role scoping rules. A follow-up phase can lift it to `(shared)/app/practice-ops` once those rules are documented and `bdmSections`/`leaderSections` get their entries.
- **Why:** ship the partner view fast and consistently; widening is a small follow-up, not part of MVP scope.

## Risks / Trade-offs

- **Schema migration on a live Neon DB** → both columns are nullable additive FKs with no destructive change; pause at the db-push step as usual.
- **Backfill writes to existing filings** → the backfill is idempotent (only sets when `assignedToId IS NULL`) and bounded; runs once via a script, not on every request. Cross-tenant safe because it joins through `client` whose `organizationId` is preserved.
- **N+1 regression in the new endpoint** → unit-style spot check during verification: the team workload route does ≤4 queries regardless of staff count.
- **RBAC namespace drift** → `analytics.*` is new; documented in `permissions.js` next to existing `reports.*`. The existing 7 analytics routes stay on `isAdmin` deliberately (in scope = the new endpoints only).
- **Heatmap without a library** → low-stakes visualization; can be replaced by a charts-lib heatmap later if needed. Built as a Tailwind grid keeps the bundle lean.
- **MVP is admin-only** → BDM/leader can't see the page yet even though the permission is broader by default; this is a sidebar-link omission only, easy to widen later.

## Migration Plan

1. Schema: add `GstFilingEntry.assignedToId` + `AccountingClient.bdmId` (nullable FKs + indexes); add `User` back-relations. `db push` + `generate`; restart dev server.
2. Backfill script: copy `client.bdmId → assignedToId` for existing client-linked filings where `assignedToId IS NULL`. One-shot, idempotent.
3. RBAC: add `analytics.view_team`/`view_all`; re-seed via the idempotent `seedRbac()`.
4. Analytics: ship 3 new endpoints (workload, heatmap, at-risk) with the new permission gate.
5. UI: the `/admin/dashboard/practice-ops` page; assignee column in `GstFilingsTable` + bulk reassign action.
6. Sidebar: add the "Practice Ops" link in `adminSections`.
Rollback = unset the assignee in UI / remove the sidebar link / leave the columns nullable; Phases 1–7 unaffected.

## Open Questions

- Should accounting-only filings without a BDM block the dashboard's "unassigned" bucket from being huge on day one? (Assumption: surface unassigned as a first-class row in the workload table — visibility is the point.)
- Heatmap window — 8 weeks, 12 weeks, or 16? (Assumption: 8 weeks, configurable via the existing `DateRangePicker`.)
- Should the at-risk weighting be configurable per-firm? (Assumption: no — fixed defaults this phase, surface the inputs alongside the score for transparency.)
