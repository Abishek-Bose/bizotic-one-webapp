## Why

The admin currently has a single Dashboard page. The product owner wants 7 additional sub-dashboards modeled after the Dreams Tech CRM template (Sales Overview, Executive, Deals, Leads, Project, Revenue Summary, Growth) so admins can slice business performance from multiple angles instead of one mixed page. The reference dashboards share a common visual grammar (KPI cards → main chart → side widget → stage charts → data table) and many widgets repeat across pages, so most of the work is building reusable primitives once and configuring thin pages on top.

This proposal covers **Phase 1 only**: the three highest-business-value dashboards that can ship from existing Bizotic data (Tasks / Clients / Invoices / Payments / Expenses) without new database models. Phase 2 (the four remaining dashboards) is outlined at the end and will get its own proposal once Phase 1 ships.

## What Changes (Phase 1)

- **Sidebar restructure** — convert the single `Dashboard` admin sidebar entry into a parent with 8 children: `Dashboard` (existing), `Sales Overview`, `Executive Dashboard`, `Deals Dashboard` (Phase 2 placeholder, "Coming soon"), `Leads Dashboard` (Phase 2 placeholder), `Project Dashboard` (Phase 2 placeholder), `Revenue Summary`, `Growth Dashboard` (Phase 2 placeholder). Phase 2 entries route to a stub `<ComingSoon />` page so the menu structure is final from day one.
- **9 reusable widget primitives** under `src/components/dashboard/widgets/` — `KpiStatCard`, `DateRangePicker`, `ExportDropdown`, `RevenueTrendChart`, `PipelineStagesChart`, `DonutBreakdown`, `StageCardWithFilters`, `DataTableCard`, `DashboardGridLayout`. All built once, used by Phase 1 AND Phase 2.
- **3 new dashboard pages** under `src/app/(admin)/admin/dashboard/{slug}/page.js` — `sales-overview`, `executive`, `revenue-summary`.
- **Analytics API additions (Phase 1 subset)** — new aggregation endpoints under `/api/analytics/` for: `executive-performance`, `revenue-vs-expense`. Existing `/api/revenue/*` endpoints reused. Phase 2 endpoints deferred.
- **Mocked forecasting** — Forecasted Revenue, Forecast Accuracy, and the "Prior Year" series in Revenue Performance Trend use a simple linear projection from historical data, clearly labeled as **estimated**. No forecasting engine.
- **Coming Soon stubs** — minimal pages for Phase 2 routes so the sidebar links don't 404.

## Non-goals (Phase 1)

- No new Prisma models in Phase 1. Deal/Lead models are Phase 2.
- No real-time updates / websockets — all charts fetch on mount + filter change.
- No backend date filtering for endpoints that don't already support it. The `DateRangePicker` is wired UI-only and emits `{from, to}`; APIs that don't yet support range filtering will ignore the params. Backend filtering added per-route in Phase 2.
- No new chart library — `recharts` (already in `package.json`) is reused.
- No mobile-app-specific layouts — responsive grid is enough.
- BDM/Leader/Member roles do NOT get these dashboards. Admin only. (Per A2.)
- No PDF/Excel export wiring — `ExportDropdown` is UI shell only and `console.warn`s.
- No dashboard customization / drag-and-drop layout editor.
- No real forecasting model — values are linear projections marked as estimates.

## Capabilities

### New Capabilities
- `dashboard-widget-primitives`: 9 reusable widget components (KPI card, date range picker, export dropdown, revenue trend chart, pipeline stages chart, donut breakdown, stage card with filters, data table card, dashboard grid layout).
- `multi-dashboard-pages-phase-1`: 3 admin sub-dashboard pages (Sales Overview / Executive / Revenue Summary) plus 4 Coming Soon stubs.
- `analytics-api-extension-phase-1`: 2 new aggregation endpoints (`executive-performance`, `revenue-vs-expense`).
- `dashboard-sidebar-grouping`: Dashboard sidebar entry restructured to parent + 8 children, matching the existing User & Team children pattern.

### Modified Capabilities
- The existing main `/admin/dashboard` page is **not rewritten** — it stays as the default landing dashboard. Only the sidebar entry around it changes shape.

## Phase 2 (deferred — will get its own proposal)

Phase 2 covers the four CRM-pipeline-flavored dashboards (Deals, Leads, Project, Growth) and the data models that back them. Outline only — not committed yet:

- **New Prisma models**: `Deal` (name, value, stage enum, pipeline enum, probability, ownerId, clientId, expectedCloseDate) and `Lead` (name, company, phone, email, status enum, source, assignedToId).
- **CRUD APIs and data-entry pages** for Deals and Leads — without these the dashboards have no data.
- **Phase 2 analytics endpoints**: `deals-by-stage`, `leads-by-stage`, `retention`, `region-growth`, `monthly-growth`.
- **4 dashboard pages**: Deals / Leads / Project / Growth — each ~80 lines composing the widget primitives built in Phase 1.
- **Sidebar wiring**: replace the Coming Soon stubs with the real pages.

Phase 2 is meaningfully bigger (new schema + migrations + data entry) so it will be proposed separately once Phase 1 is in your hands.

## Impact (Phase 1 only)

- **New files**: 9 widget components, 3 dashboard pages, 4 Coming Soon stub pages, 2 new analytics API routes.
- **Modified files**: `src/components/Sidebar.js` (Dashboard entry).
- **No DB changes**, no migrations.
- **No breaking changes** — existing `/admin/dashboard` URL keeps working.
