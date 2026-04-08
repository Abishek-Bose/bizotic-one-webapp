## Why

Phase 1 (`add-dashboard-suite-phase-1`) shipped 3 real dashboards (Sales / Executive / Revenue Summary), 9 reusable widget primitives, and 4 Coming Soon stubs for Deals / Leads / Project / Growth. Phase 2 replaces those stubs with real implementations and introduces the data model that backs them.

The Phase 1 stubs exist because Bizotic has no `Deal` or `Lead` concept in its schema. Per the user decision in Phase 1 (A1), we're now adding proper Prisma models for both, plus CRUD APIs and data-entry pages — without these, the dashboards would render against empty tables. Project Dashboard reuses the existing `Task` model and needs no new schema. Growth Dashboard derives from `Client` + `Invoice` + `Payment` aggregates.

## What Changes (Phase 2)

- **New Prisma models** — `Deal` (name, value, stage, pipeline, probability, tags, ownerId, clientId, expectedCloseDate, description) and `Lead` (name, company, phone, email, status, source, notes, assignedToId, convertedToClientId). Two new enums: `DealStage`, `DealPipeline`, `LeadStatus`. 1:1 optional `convertedToClientId` link from `Lead → Client` for the "convert lead to client" flow.
- **Deals CRUD module** — `/api/deals` (list/create), `/api/deals/[id]` (get/update/delete). Admin-only writes; admin/BDM read.
- **Leads CRUD module** — `/api/leads` (list/create), `/api/leads/[id]` (get/update/delete), `/api/leads/[id]/convert` (convert to a `Client` record and mark lead `CONVERTED`).
- **Deals management pages** — `/admin/deals` (list with filters), `/admin/deals/new` (create form), `/admin/deals/[id]` (detail + edit). Pattern matches existing tasks pages.
- **Leads management pages** — `/admin/leads` (list with filters), `/admin/leads/new` (create form), `/admin/leads/[id]` (detail + edit + "Convert to Client" action).
- **5 new analytics endpoints** under `/api/analytics/`:
  - `deals-by-stage` — Deal count + value grouped by stage, optional pipeline filter
  - `leads-by-stage` — Lead count grouped by status
  - `retention` — `{retained, churned}` from active vs deleted clients
  - `region-growth` — array of `{state, clientCount, revenue}` from `Client.state`
  - `monthly-growth` — 12-month `{month, revenue, growthPct, newCustomers, conversionPct}`
- **4 real dashboard pages** replacing Phase 1 stubs — `deals`, `leads`, `project`, `growth`. Each page is a thin composition of the Phase 1 widget primitives.
- **Sidebar additions** — `Deals` and `Leads` top-level entries under the CRM section (so admin can manage records, not only view dashboards). Match the existing pattern (Building2/UserPlus icons).

## Non-goals (Phase 2)

- No real PDF/Excel export wiring — `ExportDropdown` stays a `console.warn` shell. Defer to Phase 3.
- No backend date-range filtering on existing analytics endpoints. The `DateRangePicker` UI keeps emitting `{from, to}` but most APIs ignore it. Defer to Phase 3.
- No bulk import/CSV upload for Deals or Leads in v1.
- No automated lead scoring, no email-to-lead pipeline, no integration with external CRMs.
- No role-specific Deal/Lead pages for BDM/Leader/Member yet — admin only, per the same A2 decision from Phase 1.
- No drag-and-drop deal pipeline kanban view — list view only in v1. (Kanban is a strong follow-up.)
- No "convert deal to invoice" automation — manual link via `clientId`.

## Capabilities

### New Capabilities
- `deal-model`: New Prisma `Deal` model + `DealStage` and `DealPipeline` enums.
- `lead-model`: New Prisma `Lead` model + `LeadStatus` enum + optional `convertedToClient` relation.
- `deals-crud-api`: `/api/deals` and `/api/deals/[id]` route handlers.
- `leads-crud-api`: `/api/leads`, `/api/leads/[id]`, `/api/leads/[id]/convert` route handlers.
- `deals-management-ui`: `/admin/deals` list, create form, detail/edit page.
- `leads-management-ui`: `/admin/leads` list, create form, detail/edit page with convert action.
- `analytics-api-extension-phase-2`: 5 new aggregation endpoints.
- `multi-dashboard-pages-phase-2`: 4 admin sub-dashboard pages (Deals / Leads / Project / Growth) replacing Phase 1 stubs.

### Modified Capabilities
- **Phase 1 stubs replaced**: `/admin/dashboard/{deals,leads,project,growth}` now render real dashboards instead of `<ComingSoon />`.
- **Sidebar CRM section**: gains 2 new entries (`Deals`, `Leads`) above `Calendar`.

## Impact

- **DB changes**: 2 new tables (`Deal`, `Lead`), 3 new enums, 1 new optional FK on `Client` (back-relation only — no schema change to Client itself beyond the back-reference). Migration via `prisma db push` (consistent with prior Phase 1 fix for the SQLite/Postgres lock mismatch).
- **New files**: 2 schema additions, 6 API route files, 6 management pages, 5 analytics route files, 4 dashboard page rewrites, ~2 sidebar edits.
- **Modified files**: `prisma/schema.prisma`, `src/components/Sidebar.js`, the 4 stub dashboard pages.
- **No breaking changes** — Phase 1 dashboards continue to work unchanged. Sidebar URLs are stable.
