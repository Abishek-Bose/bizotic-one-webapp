## 1. Schema Additions

- [x] 1.1 Add `DealStage`, `DealPipeline`, `LeadStatus` enums to `prisma/schema.prisma`.
- [x] 1.2 Add `Deal` model with fields per design.md (ownerId FK to User, optional clientId FK to Client, closedAt nullable, all other fields).
- [x] 1.3 Add `Lead` model with fields per design.md (assignedToId FK to User, convertedToClientId unique optional FK to Client, convertedAt nullable).
- [x] 1.4 Add back-relations to `User` model: `deals Deal[] @relation("DealOwner")`, `leadsAssigned Lead[] @relation("LeadAssignee")`.
- [x] 1.5 Add back-relations to `Client` model: `deals Deal[]`, `convertedFrom Lead? @relation("LeadToClient")`.
- [x] 1.6 Run `npx prisma db push` to apply schema (NOT migrate dev — repo's migration_lock is still SQLite). Confirm DB updated and Prisma client regenerated.

## 2. Deals CRUD API

- [x] 2.1 Create `src/app/api/deals/route.js` — GET (list with `?stage=`, `?pipeline=`, `?ownerId=`, `?clientId=`, `?search=`, pagination) + POST (create, admin-only). Include `owner` and `client` selects.
- [x] 2.2 Create `src/app/api/deals/[id]/route.js` — GET, PUT, DELETE. PUT auto-sets `closedAt` when stage transitions to `WON` or `LOST`. Admin-only writes.

## 3. Leads CRUD API

- [x] 3.1 Create `src/app/api/leads/route.js` — GET (list with `?status=`, `?source=`, `?assignedToId=`, `?search=`, pagination) + POST (create, admin-only). Include `assignedTo` and `convertedToClient` selects.
- [x] 3.2 Create `src/app/api/leads/[id]/route.js` — GET, PUT, DELETE. Admin-only writes.
- [x] 3.3 Create `src/app/api/leads/[id]/convert/route.js` — POST. Body: `{ clientShortCode, bdmId, billingAddress?, gstin?, state?, email?, phone? }`. Validates `clientShortCode` is unique. Creates a `Client` (using `lead.name` for `clientName`, falling back lead fields where present), updates lead with `convertedToClientId` + `convertedAt` + `status: 'CONVERTED'`. Atomic via `prisma.$transaction`.

## 4. Phase 2 Analytics API Routes

- [x] 4.1 Create `src/app/api/analytics/deals-by-stage/route.js` — GET, returns `[{stage, count, value}]` for all 7 stages. Optional `?pipeline=` query param. Admin-only.
- [x] 4.2 Create `src/app/api/analytics/leads-by-stage/route.js` — GET, returns `[{status, count}]` for all 7 statuses. Admin-only.
- [x] 4.3 Create `src/app/api/analytics/retention/route.js` — GET, `?days=90`. Returns `{retained, churned, retentionPct, churnPct}`. Logic: clients created > N days ago are checked for any task/invoice/payment activity within the last N days; with-activity = retained, without = churned. Admin-only.
- [x] 4.4 Create `src/app/api/analytics/region-growth/route.js` — GET, returns `[{state, clientCount, revenue}]` aggregated from `Client.state`. Top 10 by clientCount. Clients with null state grouped under `"Unknown"`. Admin-only.
- [x] 4.5 Create `src/app/api/analytics/monthly-growth/route.js` — GET, `?year=`. Returns 12-month array of `{month, revenue, growthPct, newCustomers, conversionPct}`. growthPct computed against prior month. conversionPct = paid invoices / total invoices for that month. Admin-only.

## 5. Sidebar Additions

- [x] 5.1 Add `Briefcase` and `UserPlus` to the `lucide-react` import block in `src/components/Sidebar.js`.
- [x] 5.2 Insert `{ href: '/admin/deals', label: 'Deals', icon: Briefcase }` and `{ href: '/admin/leads', label: 'Leads', icon: UserPlus }` in `adminSections` CRM block, between `Clients` and `Tasks`.

## 6. Deals Management Pages

- [x] 6.1 Create `src/app/(admin)/admin/deals/page.js` — list page with filters (stage, pipeline, owner), search input, paginated table. Columns: Name / Stage badge / Pipeline / Value / Owner / Expected Close / Actions (edit, delete). "Create Deal" button at the top right. Reuses existing patterns from `/admin/tasks`.
- [x] 6.2 Create `src/app/(admin)/admin/deals/new/page.js` — form: name*, value*, stage select, pipeline select, probability range slider (0–100), owner select (`/api/users`), client select (`/api/clients`, optional), expected close date picker, tags input (comma-separated), description textarea. Submit POSTs to `/api/deals` and routes to `/admin/deals/[id]`.
- [x] 6.3 Create `src/app/(admin)/admin/deals/[id]/page.js` — fetch via GET `/api/deals/[id]`, show editable form. Stage dropdown triggers `closedAt` auto-set on the backend when WON/LOST. Delete button with confirm.

## 7. Leads Management Pages

- [x] 7.1 Create `src/app/(admin)/admin/leads/page.js` — list page with filters (status, source), search input, paginated table. Columns: Name / Company / Phone / Email / Status badge / Assigned To / Actions. "Create Lead" button.
- [x] 7.2 Create `src/app/(admin)/admin/leads/new/page.js` — form: name*, company, phone, email, status select, source input, assigned-to select, notes textarea. Submits to `/api/leads`.
- [x] 7.3 Create `src/app/(admin)/admin/leads/[id]/page.js` — fetch via GET `/api/leads/[id]`, edit form, **"Convert to Client"** button visible only when `status !== 'CONVERTED'`. Convert button opens a modal asking for `clientShortCode` (required, validate unique on submit), `bdmId` (required select), optional billingAddress / gstin / state. On success, modal closes, banner shows the new client link, lead status flips to CONVERTED.

## 8. Replace Stub: Deals Dashboard

- [x] 8.1 Rewrite `src/app/(admin)/admin/dashboard/deals/page.js` (currently a `<ComingSoon />` stub). Use `DashboardGridLayout` with `header` (title + DateRangePicker) and `stages` slot containing 4 × `StageCardWithFilters`: "Deals By Stage" / "Lost Deals Stage" / "Won Deals Stage" / "Deals By Year".
- [x] 8.2 Each `StageCardWithFilters` wraps a small recharts BarChart. Source: `/api/analytics/deals-by-stage?pipeline={pipeline}`. The internal pipeline filter changes the request URL.
- [x] 8.3 Add `table` slot: `DataTableCard` "Recently Created Deals" with Last 15 Days / Last 30 Days tabs. Source: `/api/deals?limit=10&sort=createdAt`. Columns: Deal Name / Stage badge / Value / Owner / Status.

## 9. Replace Stub: Leads Dashboard

- [x] 9.1 Rewrite `src/app/(admin)/admin/dashboard/leads/page.js`. Same layout as Deals dashboard but with 3 × `StageCardWithFilters` ("Leads By Stage" / "Lost Leads Stage" / "Won Leads Stage").
- [x] 9.2 Source: `/api/analytics/leads-by-stage`.
- [x] 9.3 Table: `DataTableCard` "Recently Created Leads" — columns Lead Name / Company / Phone / Status / Assigned To. Source: `/api/leads?limit=10&sort=createdAt`.

## 10. Replace Stub: Project Dashboard

- [x] 10.1 Rewrite `src/app/(admin)/admin/dashboard/project/page.js`. **No new model** — uses existing Tasks. 3 × `StageCardWithFilters` ("Projects By Stage" / "Lost Projects Stage" / "Won Projects Stage") sourced from `/api/tasks` grouped by `status` (uses the same `STATUS_LABELS` mapping from Executive Dashboard: ASSIGNED→Prospecting, PROCESSING→Qualification, REVISION→Proposal, ON_HOLD→Negotiation, COMPLETED→Closing).
- [x] 10.2 Table: `DataTableCard` "Recent Projects" — columns Name (description) / Client / Priority (mocked from `category` for now) / Due Date (= deadline). CTA button "Add Project" routes to `/admin/tasks`.

## 11. Replace Stub: Growth Dashboard

- [x] 11.1 Rewrite `src/app/(admin)/admin/dashboard/growth/page.js`. Header: title + `ExportDropdown`. KPIs row: Total Revenue Growth, Conversion Rate, New Customers, Monthly Growth % — all from `/api/analytics/monthly-growth?year={currentYear}`.
- [x] 11.2 Main chart: `RevenueTrendChart` "Growth Trend" — line chart from monthly-growth data, x = month, y = revenue, single series.
- [x] 11.3 Side widget: `DonutBreakdown` "Retention" from `/api/analytics/retention?days=90` — `Retained` vs `Churned` with green/red colors and centerValue showing retention %.
- [x] 11.4 Stages slot: `PipelineStagesChart` bars variant "Region-wise Growth" from `/api/analytics/region-growth`. Stages array maps `[{state, clientCount}]` → `[{label: state, count: clientCount}]`.
- [x] 11.5 Table: `DataTableCard` "Revenue Growth Overview" from monthly-growth — columns Period (month) / Customers / Conversion / Revenue / Growth % (with up/down arrow) / Status (On Track / Below Target based on growth ≥ 0).

## 12. Polish & Verify

- [x] 12.1 Verify dark mode on every new page using existing CSS variables (`var(--card-bg)`, etc.).
- [x] 12.2 Verify responsive layout on each new page (≥1024 desktop, 768 tablet, 375 mobile).
- [x] 12.3 Run `npx next build` and fix any new ESLint / prerender warnings. Confirm all 4 dashboard routes still build as static.
- [x] 12.4 Click each new sidebar entry (Deals, Leads) and each rewritten dashboard route. Confirm no 404s, no console errors.
- [x] 12.5 Smoke test: create a Deal via the form, see it on the Deals dashboard recent table. Create a Lead, convert it to a Client, verify the Client appears in `/admin/clients`.
