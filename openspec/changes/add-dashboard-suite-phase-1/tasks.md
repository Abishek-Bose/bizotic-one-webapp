## 1. Sidebar Restructure

- [x] 1.1 Modify `src/components/Sidebar.js` adminSections — convert the `Dashboard` entry from a single link into a parent with `children`: Dashboard, Sales Overview, Executive Dashboard, Deals Dashboard, Leads Dashboard, Project Dashboard, Revenue Summary, Growth Dashboard. Match the existing User & Team children pattern (lines 30–36).

## 2. Reusable Widget Primitives (all 9 — used by Phase 1 + Phase 2)

- [x] 2.1 Create `src/components/dashboard/widgets/KpiStatCard.js` — props: `label`, `value`, `delta` (number), `deltaSuffix` ("vs Last Week" etc.), `icon`, `avatarStack` (array). Green chip + up arrow for positive delta, red + down arrow for negative.
- [x] 2.2 Create `src/components/dashboard/widgets/DateRangePicker.js` — controlled, displays `DD MMM YYYY – DD MMM YYYY`, prev/next arrows step by current span, opens a small popover with two date inputs and "Apply" button. Emits `{from, to}`.
- [x] 2.3 Create `src/components/dashboard/widgets/ExportDropdown.js` — dropdown menu shell with "Export as PDF" / "Export as Excel" items. Phase 1 just `console.warn('Export not implemented')`.
- [x] 2.4 Create `src/components/dashboard/widgets/RevenueTrendChart.js` — recharts ComposedChart wrapper with Weekly/Monthly/Yearly tabs (controlled or uncontrolled). Accepts `data`, `series` (array of `{key, label, color, type: 'area'|'line'|'bar', dashed?: boolean}`). Used for revenue, sales growth, growth trend, forecast (forecast series uses `dashed: true` + `(est.)` legend suffix).
- [x] 2.5 Create `src/components/dashboard/widgets/PipelineStagesChart.js` — two render modes via `variant` prop: `'bars'` (horizontal recharts BarChart) or `'funnel'` (custom CSS funnel of 5 stages). Accepts `stages` array `[{label, count, value}]`.
- [x] 2.6 Create `src/components/dashboard/widgets/DonutBreakdown.js` — recharts PieChart with center value and legend showing `{label, value, deltaPct}`. Configurable colors.
- [x] 2.7 Create `src/components/dashboard/widgets/StageCardWithFilters.js` — card shell: title left, two dropdowns right (`pipelineOptions`, `rangeOptions`). Children render area for any chart. Manages filter state internally and emits `onFilterChange({pipeline, range})`. (Built in Phase 1, used in Phase 2.)
- [x] 2.8 Create `src/components/dashboard/widgets/DataTableCard.js` — card with title, optional tabs, optional CTA button (right), table with `columns` config (`{key, label, render?}`), `rows`, empty state.
- [x] 2.9 Create `src/components/dashboard/widgets/DashboardGridLayout.js` — pure layout component: KPI grid row → main+side row (2/3 + 1/3) → optional stage cards row → optional table row. All slots optional (children-as-named-slots pattern).

## 3. Coming Soon Stub (shared)

- [x] 3.1 Create `src/components/dashboard/ComingSoon.js` — centered icon + title + "This dashboard is coming in Phase 2." text. Reusable.

## 4. Phase 1 Analytics API Routes

- [x] 4.1 Create `src/app/api/analytics/executive-performance/route.js` — GET, returns array of `{user: {id, name}, tasksCompleted, tasksOpen, revenue, conversionPct}` for users with role `team_leader`. Range query param `weekly` | `monthly` | `yearly`. Admin only.
- [x] 4.2 Create `src/app/api/analytics/revenue-vs-expense/route.js` — GET, returns 12-month array of `{month, revenue, expense}`. Year query param defaults to current year. Admin only.

## 5. Sales Overview Page

- [x] 5.1 Create `src/app/(admin)/admin/dashboard/sales-overview/page.js`. Use `DashboardGridLayout`. KPIs: MTD Revenue, YTD Revenue, Conversion %, Invoices Won, Invoices Lost, Avg Invoice Size — fetched from `/api/revenue/monthly`, `/api/revenue/yearly`, `/api/billing` and computed client-side.
- [x] 5.2 Main chart: `RevenueTrendChart` ("Sales Growth") fed by `/api/revenue/monthly`. Side widget: `DonutBreakdown` paid vs unpaid invoices.
- [x] 5.3 Table: `DataTableCard` "Recently Created Invoices" — columns Client / Amount / Status / Date. Source: `/api/invoices?limit=10&sort=createdAt`.

## 6. Executive Dashboard Page

- [x] 6.1 Create `src/app/(admin)/admin/dashboard/executive/page.js`. KPIs: Sales Revenue, New Clients (this month vs last), Target Achievement (mocked target = ₹X, configurable constant), Profit % (revenue − expense / revenue).
- [x] 6.2 Activity Counts card: Calls / Emails / Meetings — bucket from `Activity.action` string matching (`/CALL/i`, `/EMAIL/i`, `/MEETING/i`); falls back to 0 if no matches. Renders as a 3-cell mini grid inside a `KpiStatCard`-like wrapper.
- [x] 6.3 Main chart: `RevenueTrendChart` "Forecast Overview" — actual series from `/api/revenue/monthly` + linear projection (next 3 months) labeled as estimated/dashed. Side widget: `PipelineStagesChart` funnel variant from Task statuses (groupBy on existing `/api/tasks`).
- [x] 6.4 Table: `DataTableCard` "Executive Performance Overview" from `/api/analytics/executive-performance`. Columns: Executive Name / Deals Closed / Revenue Generated / Conversion % / Status.

## 7. Revenue Summary Page

- [x] 7.1 Create `src/app/(admin)/admin/dashboard/revenue-summary/page.js`. Header: title + `ExportDropdown`. KPIs row 1: Total Revenue, Revenue Growth %, ARR (yearly projection from monthly avg × 12, mocked label), Forecasted Revenue (linear projection, mocked label).
- [x] 7.2 Main chart: `RevenueTrendChart` "Revenue Performance Trend" with 3 series (Actual / Forecasted=mocked-dashed / Prior Year). Side widget: `DonutBreakdown` "Revenue Breakdown" by client (top 4 + Other) from `/api/revenue/by-client`.
- [x] 7.3 "Revenue vs Expense" — `RevenueTrendChart` with grouped bars from `/api/analytics/revenue-vs-expense`. Year filter dropdown.
- [x] 7.4 Performance Metrics row (KPIs): Avg Invoice Value, Deals Closed (PAID invoice count), Win Rate (PAID / total invoices), Sales Cycle (avg `task.completedAt - task.createdAt` in days for completed tasks).

## 8. Coming Soon Stub Pages (Phase 2 placeholders)

- [x] 8.1 Create `src/app/(admin)/admin/dashboard/deals/page.js` — renders `<ComingSoon title="Deals Dashboard" />`.
- [x] 8.2 Create `src/app/(admin)/admin/dashboard/leads/page.js` — renders `<ComingSoon title="Leads Dashboard" />`.
- [x] 8.3 Create `src/app/(admin)/admin/dashboard/project/page.js` — renders `<ComingSoon title="Project Dashboard" />`.
- [x] 8.4 Create `src/app/(admin)/admin/dashboard/growth/page.js` — renders `<ComingSoon title="Growth Dashboard" />`.

## 9. Polish & Verify

- [x] 9.1 Verify dark mode on every new page using existing `var(--card-bg)`, `var(--gray-500)`, etc. tokens.
- [x] 9.2 Verify responsive layout (≥1024 desktop, 768 tablet stack, 375 mobile single column) on each page.
- [x] 9.3 Run `npm run build` and fix any ESLint warnings introduced.
- [x] 9.4 Click each new sidebar link and confirm it routes correctly (real pages render, stubs render, no 404s).
