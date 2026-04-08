## Why

Phase 1 shipped the widget primitives + 3 real dashboards. Phase 2 added the Deal/Lead data model + 4 more dashboards + management pages. Both phases left three deliberate gaps:

1. **Date range pickers don't actually filter anything** — they emit `{from, to}` but every analytics endpoint ignores the params.
2. **Export buttons are fake** — `ExportDropdown` is a `console.warn` shell.
3. **Deal/Lead CRUD has no audit trail** — none of the create/update/delete operations write to the existing `Activity` model that everything else uses.

Phase 3 closes those three gaps. After Phase 3, the dashboard suite is **functionally complete**: filters work, exports work, auditing works. No new features, no new dashboards — just finishing what's already there.

## What Changes

- **Backend date-range filtering** — every analytics endpoint and the relevant revenue endpoints accept `?from=&to=` and filter accordingly. Date format ISO `YYYY-MM-DD`. Defaults: if neither param present, fall back to current behavior (no change). If one is present, use it as a half-open range.
- **Wire `DateRangePicker` to the API** — every Phase 1 + Phase 2 dashboard page passes the picker value into its `fetch` calls and refetches when the range changes. The picker becomes load-bearing instead of cosmetic.
- **Real PDF export** via `jspdf` + `jspdf-autotable` (already in `package.json`) — a single shared `exportDashboardPdf({title, kpis, tables})` utility under `src/lib/exportDashboard.js`. Each dashboard declares its own export config (page title, KPI list, primary table). PDF includes the Bizotic header, date range, KPIs as a 2-column block, and tables.
- **Real Excel export** via SheetJS (`xlsx` — to be added to package.json) — same shape: `exportDashboardExcel({title, kpis, tables})` produces an `.xlsx` with one sheet per table plus a "Summary" sheet for KPIs.
- **`ExportDropdown` wiring** — accepts `onExportPdf` and `onExportExcel` props (already supported, just needs callers to pass them). Each dashboard page passes the dashboard-specific export config.
- **Activity log integration for Deal/Lead CRUD** — `POST/PUT/DELETE` on `/api/deals`, `/api/deals/[id]`, `/api/leads`, `/api/leads/[id]`, `/api/leads/[id]/convert` write to `prisma.activity.create` with action strings like `DEAL_CREATED`, `DEAL_UPDATED`, `DEAL_DELETED`, `LEAD_CONVERTED`, etc. The Activity model currently requires `taskId` — see design.md for the schema fix.

## Non-goals

- **No new dashboards.** Phase 3 is polish only.
- **No new data models** other than the small `Activity` schema fix described in design.md.
- **No real-time updates / websockets.**
- **No migration history cleanup.** The SQLite-era `migration_lock.toml` mismatch is real and worth fixing, but it's destructive (involves moving `prisma/migrations/` aside) and deserves its own dedicated change proposal with a backup step. Listed in "Future" at the bottom.
- **No kanban board for deals.** Still a great follow-up, but it's a feature, not polish.
- **No BDM/Leader/Member dashboard ports.** Per the original Phase 1 A2 decision — admin only.
- **No bulk CSV import** for Deals or Leads.
- **No email notifications** when deals close — the Notification model exists but Phase 3 keeps the audit trail in `Activity` only.
- **No date-range filtering on the management pages** (`/admin/deals`, `/admin/leads`) — only the *dashboard* pages get filtering. Management pages already have status/stage filters which cover their use cases.

## Capabilities

### New Capabilities
- `dashboard-date-filtering`: backend `?from=&to=` support on all analytics + revenue endpoints; dashboard pages pass the picker value into fetches.
- `dashboard-pdf-export`: shared `exportDashboardPdf` utility + per-dashboard export configs + wired `ExportDropdown` calls.
- `dashboard-excel-export`: shared `exportDashboardExcel` utility (uses `xlsx`) + per-dashboard configs + wired `ExportDropdown` calls.
- `deal-lead-audit-log`: Deal/Lead CRUD endpoints write to the `Activity` model on every mutation.

### Modified Capabilities
- **Activity model** gets a small schema relaxation: `taskId` becomes optional (`String?`) and two new optional FKs (`dealId`, `leadId`) are added so Deal/Lead activities can be recorded without a fake task. See design.md for the exact diff.
- All 7 dashboard pages get a small `useEffect` change so they re-fetch when `dateRange` changes.
- All 7 analytics route files get a `from`/`to` parsing block.
- The 5 Deal/Lead CRUD endpoints get an `await prisma.activity.create(...)` call.

## Impact

- **DB changes**: 1 schema relaxation (Activity.taskId nullable + 2 new optional FKs). Applied via `prisma db push` (consistent with Phase 1+2).
- **New dependencies**: `xlsx` (~500 KB) added to `package.json`.
- **New files**: 1 export utility (`src/lib/exportDashboard.js`).
- **Modified files**: 7 dashboard pages, 7 analytics routes, 5 Deal/Lead routes, `prisma/schema.prisma`, `package.json`.
- **No breaking changes** — existing URLs, existing endpoint shapes, existing DB rows are all preserved.

## Future (deferred — separate proposals)

- Migration history cleanup (resolve SQLite/Postgres `migration_lock.toml` mismatch). Destructive — needs its own change with a backup step.
- Kanban board view for `/admin/deals`.
- Lead → Deal conversion flow (currently only Lead → Client).
- BDM/Leader/Member dashboard ports.
- CSV bulk import for Deals/Leads.
- Email notifications on deal close / lead convert.
