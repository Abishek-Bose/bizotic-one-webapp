## Architectural Overview

### Layered structure

```
src/components/dashboard/widgets/   ← reusable primitives (built once, used by Phase 1 + Phase 2)
src/app/(admin)/admin/dashboard/    ← thin pages composing widgets
src/app/api/analytics/              ← new aggregation endpoints
```

The dominant insight from the reference research is that all 8 dashboards are configurations of the same ~9 widget primitives. Build the primitives well, and the pages become ~80 lines each. Phase 1 builds **all 9 primitives** even though only 3 pages use them, because Phase 2 will reuse them as-is.

### Reusable widget primitives (all built in Phase 1)

| Component | Purpose | Used by Phase 1 | Used by Phase 2 |
|---|---|---|---|
| `KpiStatCard` | Label, large value, delta chip (+/− %), optional icon/avatar stack | Sales / Executive / Revenue Summary | Growth |
| `DateRangePicker` | `DD MMM YYYY – DD MMM YYYY` with prev/next arrows, controlled, emits `{from, to}` | Sales / Executive / Revenue Summary | Deals / Leads / Project / Growth |
| `ExportDropdown` | PDF / Excel dropdown shell (no-op `console.warn` in Phase 1) | Revenue Summary | Growth |
| `RevenueTrendChart` | recharts ComposedChart with Weekly/Monthly/Yearly tabs, dual/triple series capable | Sales / Executive / Revenue Summary | Growth |
| `PipelineStagesChart` | Two render modes via `variant` prop: `'bars'` (horizontal recharts BarChart) or `'funnel'` (custom CSS funnel of 5 stages) | Executive | Deals / Leads / Project / Growth (region) |
| `DonutBreakdown` | recharts PieChart with center value and legend showing `{label, value, deltaPct}` | Sales (paid vs unpaid) / Executive (conversion) / Revenue Summary (by category) | Growth (retention) |
| `StageCardWithFilters` | Card shell: title left, two dropdowns right (`pipelineOptions`, `rangeOptions`). Manages filter state internally | (none) | Deals / Leads / Project (the dominant block) |
| `DataTableCard` | Card-wrapped table with title, optional tabs, optional CTA button, configurable columns | Sales (Recent Invoices) / Executive (Performance) | Deals / Leads / Project / Growth |
| `DashboardGridLayout` | Pure layout: 4-col KPI row → 2/3+1/3 split → 2-col stage grid → full-width table | All Phase 1 pages | All Phase 2 pages |

### Phase 1 data sources

Phase 1 dashboards use **only existing data**: Tasks, Clients, Invoices, Payments, Expenses, Activities, Users.

| Reference concept | Bizotic source (Phase 1) | Notes |
|---|---|---|
| Revenue (paid) | `Invoice` where `status = PAID` + sum `Payment.amount` | Source of truth |
| Revenue (outstanding) | `Invoice` where `status IN (SENT, PARTIALLY_PAID, OVERDUE)` | |
| Customer / Contact | `Client` | 1:1 |
| Activity (calls/emails/meetings) | `Activity.action` string matching: `/CALL/i`, `/EMAIL/i`, `/MEETING/i` | Falls back to 0 if no matches — acceptable |
| Sales rep / Executive | `User` where `role = team_leader` | Performance: tasks led + completed |
| Pipeline (Executive only) | `Task` count by `status` | Maps the 5 task statuses to a funnel |
| Expense | `Expense.amount` | For Revenue vs Expense chart |

**Phase 2 will introduce** dedicated `Deal` and `Lead` models so that Deals/Leads dashboards have proper data instead of approximating from Tasks/Clients. Phase 1 makes no use of these models — when they land in Phase 2, no Phase 1 code will need to change.

### Per-Phase-1-page composition

| Page | KPI cards | Main chart | Side widget | Stage block | Table |
|---|---|---|---|---|---|
| Sales Overview | MTD Revenue, YTD Revenue, Conversion %, Invoices Won, Invoices Lost, Avg Invoice Size | `RevenueTrendChart` ("Sales Growth", from `/api/revenue/monthly`) | `DonutBreakdown` (paid vs unpaid invoices) | (none — Phase 2 adds invoice-stage chart) | `DataTableCard` "Recent Invoices" |
| Executive | Sales Revenue, New Clients, Target Achievement (mocked target), Profit % | `RevenueTrendChart` ("Forecast Overview" — actual + linear projection labeled estimated) | `KpiStatCard` (Activity Counts: Calls/Emails/Meetings from `Activity` model) | `PipelineStagesChart` funnel (Task statuses) | `DataTableCard` "Executive Performance Overview" from `/api/analytics/executive-performance` |
| Revenue Summary | Total Revenue, Revenue Growth %, ARR (mocked yearly projection), Forecasted Revenue (mocked), Avg Invoice Value, Deals Closed (PAID invoice count), Win Rate, Sales Cycle (avg days `task.createdAt → completedAt`) | `RevenueTrendChart` "Revenue Performance Trend" with 3 series: Actual / Forecasted (mocked) / Prior Year | `DonutBreakdown` "Revenue Breakdown" by client (top 4 + Other) from `/api/revenue/by-client` | `RevenueTrendChart` (grouped bars variant) "Revenue vs Expense" from `/api/analytics/revenue-vs-expense` | (none) |

### Mocked forecasting strategy

Forecasted values use **simple linear projection from the trailing 6 months**:

```js
function projectNext(months) {
  const last6 = months.slice(-6)
  const slope = (last6[5].value - last6[0].value) / 5
  return last6[5].value + slope * 1  // next month
}
```

Visual: every forecasted value gets a `(est.)` suffix and the chart series uses a dashed line. This is honest — the user sees what's a real number vs an estimate.

### Phase 1 analytics API surface (new)

Routes added under `src/app/api/analytics/`:

- `GET /api/analytics/executive-performance?range=` — array of `{user: {id, name}, tasksCompleted, tasksOpen, revenue, conversionPct}` for users with role `team_leader`. Range = `weekly` | `monthly` | `yearly`.
- `GET /api/analytics/revenue-vs-expense?year=` — 12-month array of `{month, revenue, expense}`. Year defaults to current.

Both routes admin-only via `getAuthUser()` + role check. Return shape `{ data: [...] }` for consistency.

Existing `/api/revenue/{weekly,monthly,yearly,by-client}` are reused as-is.

### Phase 2 routes (deferred — listed for context)

To be added in the Phase 2 proposal:

- `/api/analytics/deals-by-stage` — needs new `Deal` model
- `/api/analytics/leads-by-stage` — needs new `Lead` model
- `/api/analytics/retention` — based on active vs deleted clients in window
- `/api/analytics/region-growth` — `Client.state` aggregation
- `/api/analytics/monthly-growth` — composite metric

### Why no new chart library

`recharts` is already a dependency and is used by `RevenueAnalytics.js`, `TaskPipeline.js`, `TasksOverview.js`. Adding another lib (e.g., apexcharts) would bloat the bundle. The reference uses ApexCharts, but every chart shown can be built with recharts (Area, Bar, Pie, custom funnel via styled divs, ComposedChart for dual-axis).

### What we're NOT solving in Phase 1

- **No backend date filtering** for endpoints that don't already support it. The `DateRangePicker` is wired UI-only. Phase 2 adds backend filtering per route.
- **Activity counts** are bucketed by `Activity.action` string matching. If those strings don't exist, the card shows zeros — acceptable for v1.
- **Forecasting** is mocked (linear projection). No ML, no time-series forecasting.
- **"Top Deals by company" with country flags** doesn't fit Bizotic clients (no country field). Replaced with "Top Clients by Revenue" using existing `/api/revenue/by-client`.
- **Coming Soon stubs** are minimal — just centered text + icon. They link nowhere.

### Coming Soon stub component

A single shared stub component `src/components/dashboard/ComingSoon.js`:

```jsx
export default function ComingSoon({ title }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <Construction size={48} className="mb-4 text-[var(--gray-500)]" />
      <h1 className="text-xl font-bold text-[var(--foreground)]">{title}</h1>
      <p className="mt-2 text-sm text-[var(--gray-500)]">This dashboard is coming in Phase 2.</p>
    </div>
  )
}
```

Used by 4 Phase 2 placeholder pages (Deals / Leads / Project / Growth).
