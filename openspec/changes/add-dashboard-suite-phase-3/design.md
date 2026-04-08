## Architectural Overview

Phase 3 is **strictly polish**. Three concerns, three approaches:

```
src/lib/exportDashboard.js                  ← NEW: PDF + Excel utility
src/app/api/analytics/*/route.js            ← MODIFY: parse from/to query params
src/app/api/revenue/*/route.js              ← MODIFY: parse from/to where applicable
src/app/(admin)/admin/dashboard/*/page.js   ← MODIFY: pass dateRange to fetch + wire ExportDropdown
src/app/api/deals/*/route.js                ← MODIFY: write to Activity on mutations
src/app/api/leads/*/route.js                ← MODIFY: write to Activity on mutations
prisma/schema.prisma                        ← MODIFY: relax Activity model (taskId nullable)
package.json                                ← MODIFY: add xlsx dependency
```

No new dashboard pages. No new widgets. No new models.

### Activity model schema relaxation

Currently `Activity.taskId` is required (`String`, NOT NULL) and the `task` relation is non-nullable. This was fine when activities only existed for tasks. Phase 3 needs Deal/Lead activities, so we relax the constraint:

```prisma
model Activity {
  id        String   @id @default(cuid())
  taskId    String?            // was: String
  dealId    String?            // NEW
  leadId    String?            // NEW
  userId    String
  action    String
  details   String
  createdAt DateTime @default(now())
  user      User     @relation(fields: [userId], references: [id])
  task      Task?    @relation(fields: [taskId], references: [id])  // was: Task @relation(...)
  deal      Deal?    @relation(fields: [dealId], references: [id])  // NEW
  lead      Lead?    @relation(fields: [leadId], references: [id])  // NEW
}
```

**Required back-relations on `Task`, `Deal`, `Lead`** — add `activities Activity[]` to each. Task already has it; Deal and Lead need it added.

This is purely additive — existing Activity rows continue to satisfy the constraint (they all have a `taskId`). New Deal/Lead activities supply `dealId`/`leadId` instead. Applied via `prisma db push`.

### Date range filtering convention

All analytics + revenue endpoints adopt a single convention:

```js
const { searchParams } = new URL(req.url)
const from = searchParams.get('from')
const to = searchParams.get('to')

// Apply to whichever date field the route already filters on
const dateFilter = {}
if (from) dateFilter.gte = new Date(from)
if (to) dateFilter.lte = new Date(`${to}T23:59:59.999Z`)
const where = {}
if (Object.keys(dateFilter).length > 0) {
  where.invoiceDate = dateFilter  // or createdAt, completedAt, etc. per route
}
```

**Per-route date field mapping:**

| Route | Date field |
|---|---|
| `/api/analytics/deals-by-stage` | `Deal.createdAt` |
| `/api/analytics/leads-by-stage` | `Lead.createdAt` |
| `/api/analytics/executive-performance` | `Task.completedAt` for closed; `Task.createdAt` for total |
| `/api/analytics/revenue-vs-expense` | `Invoice.invoiceDate` + `Expense.date` |
| `/api/analytics/retention` | `Client.createdAt` (cutoff) — `days` param stays as fallback |
| `/api/analytics/region-growth` | `Client.createdAt` (optional clamp) |
| `/api/analytics/monthly-growth` | `Invoice.invoiceDate` + `Client.createdAt` |
| `/api/revenue/monthly` | `Invoice.invoiceDate` (already partly supports it) |
| `/api/revenue/by-client` | `Invoice.invoiceDate` |

### Front-end wiring pattern

Each dashboard page that has a `DateRangePicker` does this:

```js
const [dateRange, setDateRange] = useState({ from: '', to: '' })

useEffect(() => {
  const params = new URLSearchParams()
  if (dateRange.from) params.set('from', dateRange.from)
  if (dateRange.to) params.set('to', dateRange.to)
  fetch(`/api/analytics/deals-by-stage?${params}`).then(...)
}, [dateRange])
```

Already-existing fetch calls become `useCallback`-wrapped or get a `dateRange` dependency in their `useEffect`.

### Export utility — `src/lib/exportDashboard.js`

Single shared module with two exported functions:

```js
export async function exportDashboardPdf({ title, subtitle, kpis, tables }) {
  const { default: jsPDF } = await import('jspdf')
  const { default: autoTable } = await import('jspdf-autotable')
  // ... lazy-load to keep main bundle slim
}

export async function exportDashboardExcel({ title, kpis, tables }) {
  const XLSX = await import('xlsx')
  // ...
}
```

**Inputs**:
- `title` — page heading (e.g. "Sales Overview")
- `subtitle` — optional, e.g. "Date range: 01 Jan – 31 Mar 2026"
- `kpis` — array of `{label, value, delta?}` — rendered as a 2-column block in PDF, a "Summary" sheet in Excel
- `tables` — array of `{title, columns, rows}` where `columns` is `[{label, key}]` and `rows` is `[{...}]` — one section per table in PDF, one sheet per table in Excel

**Lazy import** the chart libraries — they're large. Both `jspdf` and `xlsx` are imported via dynamic `import()` so they don't bloat the main JS bundle.

### Per-dashboard export config

Each page declares an `exportConfig()` function that returns the inputs above. Example for Sales Overview:

```js
function buildExportConfig() {
  return {
    title: 'Sales Overview',
    subtitle: dateRange.from && dateRange.to ? `${dateRange.from} – ${dateRange.to}` : 'All time',
    kpis: [
      { label: 'MTD Revenue', value: formatINR(mtdRevenue) },
      { label: 'YTD Revenue', value: formatINR(ytdRevenue) },
      { label: 'Conversion Rate', value: `${conversionPct.toFixed(1)}%` },
      { label: 'Avg Invoice Size', value: formatINR(avgInvoiceSize) },
    ],
    tables: [
      {
        title: 'Recent Invoices',
        columns: [
          { label: 'Client', key: 'client' },
          { label: 'Invoice #', key: 'invoiceNumber' },
          { label: 'Amount', key: 'amount' },
          { label: 'Status', key: 'status' },
          { label: 'Date', key: 'date' },
        ],
        rows: recentInvoices.map(r => ({
          client: r.client?.clientName || '',
          invoiceNumber: r.invoiceNumber,
          amount: formatINR(r.grandTotal),
          status: r.status,
          date: new Date(r.invoiceDate).toLocaleDateString('en-GB'),
        })),
      },
    ],
  }
}
```

`ExportDropdown` is then passed `onExportPdf={() => exportDashboardPdf(buildExportConfig())}` and similarly for Excel.

### Activity log convention for Deal/Lead

Single helper at the top of each route file:

```js
async function logActivity({ userId, dealId, leadId, action, details }) {
  await prisma.activity.create({
    data: { userId, dealId: dealId || null, leadId: leadId || null, taskId: null, action, details },
  })
}
```

**Action strings** (consistent with existing `FILE_UPLOADED`, `STATUS_CHANGED` patterns in the codebase):

| Endpoint | Action |
|---|---|
| `POST /api/deals` | `DEAL_CREATED` |
| `PUT /api/deals/[id]` (stage change) | `DEAL_STAGE_CHANGED` |
| `PUT /api/deals/[id]` (other field changes) | `DEAL_UPDATED` |
| `DELETE /api/deals/[id]` | `DEAL_DELETED` |
| `POST /api/leads` | `LEAD_CREATED` |
| `PUT /api/leads/[id]` (status change) | `LEAD_STATUS_CHANGED` |
| `PUT /api/leads/[id]` (other field changes) | `LEAD_UPDATED` |
| `DELETE /api/leads/[id]` | `LEAD_DELETED` |
| `POST /api/leads/[id]/convert` | `LEAD_CONVERTED` |

`details` is a short human-readable string like `"Deal ABC moved from QUALIFICATION to NEGOTIATION"` or `"Lead Jane Doe converted to client C0042"`.

### What we're explicitly NOT solving in Phase 3

- **Activity feed UI for Deals/Leads** — the data gets logged but there's no "Recent Activity" widget on Deal/Lead pages yet. Could be a Phase 4 follow-up using the existing `RecentActivity` component.
- **Notification creation** — Activity is written, but no `Notification` rows are created. Different mechanism, different scope.
- **Old activities migration** — existing activities all have `taskId` set, so the relaxation is purely forward-compatible. No backfill needed.
- **Export styling** — PDF uses default `jspdf-autotable` styling. Excel uses default SheetJS styling. No custom branding beyond a header line. If you want branded PDFs (logo, colored headers), that's a separate task.
- **Date range presets** ("Last 7 days", "MTD", "QTD", "YTD") — `DateRangePicker` only has prev/next + custom inputs. Adding presets is a small follow-up to the widget, not required for Phase 3.

### Open questions for the user (please confirm before implementation)

1. **Excel library**: The plan uses `xlsx` (SheetJS Community Edition, ~500 KB). Acceptable, or do you prefer `exceljs` (heavier but more features)?
2. **Export details**: For the PDF, should the export include the **chart screenshots** as images, or just the underlying tables and KPIs as numbers? Including chart images requires `html2canvas` or recharts SVG-to-PNG conversion — significantly more work and dependency. **My default**: tables + KPIs only, no chart images.
3. **Activity log details strings**: my defaults are short English strings. Acceptable, or do you want a structured JSON format like `{from: "QUALIFICATION", to: "NEGOTIATION"}` instead?
4. **Deal stage change vs. update**: when only the `stage` changes, should the action be `DEAL_STAGE_CHANGED` (more specific, my default) or always `DEAL_UPDATED` (simpler)?
