## 1. Schema Relaxation for Activity

- [x] 1.1 Modify `prisma/schema.prisma` Activity model: change `taskId` from `String` to `String?`, change `task` relation to optional, add `dealId String?` + `leadId String?` + `deal Deal?` + `lead Lead?` relations.
- [x] 1.2 Add `activities Activity[]` back-relation to `Deal` model.
- [x] 1.3 Add `activities Activity[]` back-relation to `Lead` model.
- [x] 1.4 Run `npx prisma db push`. Confirm no data loss. Restart dev server reminder.

## 2. Add xlsx Dependency

- [x] 2.1 Run `npm install xlsx`. Verify it lands in `package.json` `dependencies`.

## 3. Shared Export Utility

- [x] 3.1 Create `src/lib/exportDashboard.js` with two exports: `exportDashboardPdf({title, subtitle, kpis, tables})` and `exportDashboardExcel({title, kpis, tables})`. Both lazy-import their underlying lib via dynamic `import()` to keep main bundle slim.
- [x] 3.2 PDF: add Bizotic header line at top (page title), subtitle (date range string), KPI 2-column block, then one `autoTable` per table. Use `jspdf` + `jspdf-autotable` (already in package.json).
- [x] 3.3 Excel: produce a workbook with one "Summary" sheet (KPIs as a 2-column key/value list) plus one sheet per table (column headers + rows). Trigger download via `XLSX.writeFile(wb, '${title}.xlsx')`.

## 4. Backend Date Filtering — Analytics Routes

- [x] 4.1 Update `src/app/api/analytics/deals-by-stage/route.js` — accept `?from=&to=`, filter `Deal.createdAt`.
- [x] 4.2 Update `src/app/api/analytics/leads-by-stage/route.js` — accept `?from=&to=`, filter `Lead.createdAt`.
- [x] 4.3 Update `src/app/api/analytics/executive-performance/route.js` — accept `?from=&to=` and use it as the activity window (overriding the existing `range` shorthand when present).
- [x] 4.4 Update `src/app/api/analytics/revenue-vs-expense/route.js` — accept `?from=&to=` (override the year query param when present).
- [x] 4.5 Update `src/app/api/analytics/retention/route.js` — accept `?from=&to=`. When given, use as the activity window instead of `?days=`.
- [x] 4.6 Update `src/app/api/analytics/region-growth/route.js` — accept `?from=&to=`, clamp `Client.createdAt` to the window when both present.
- [x] 4.7 Update `src/app/api/analytics/monthly-growth/route.js` — accept `?from=&to=`. When given, use it instead of `?year=` to define month buckets (clip to the window).

## 5. Backend Date Filtering — Revenue Routes

- [x] 5.1 Update `src/app/api/revenue/by-client/route.js` — accept `?from=&to=`, filter the included `newInvoices` and recompute totals.
- [x] 5.2 Confirm `src/app/api/revenue/monthly/route.js` already supports the `from`/`to` params; if not, add per the convention in design.md.

## 6. Front-End Wiring — Phase 1 Dashboards

- [x] 6.1 `sales-overview/page.js` — add `dateRange` to fetch dependencies, pass `?from=&to=` to `/api/revenue/monthly` and `/api/invoices`.
- [x] 6.2 `executive/page.js` — same wiring for monthly revenue, tasks, activities, expenses, and `/api/analytics/executive-performance`.
- [x] 6.3 `revenue-summary/page.js` — same wiring for monthly revenue, by-client, revenue-vs-expense, tasks, invoices.

## 7. Front-End Wiring — Phase 2 Dashboards

- [x] 7.1 `dashboard/deals/page.js` — wire `dateRange` into `/api/analytics/deals-by-stage` and `/api/deals` fetches.
- [x] 7.2 `dashboard/leads/page.js` — wire `dateRange` into `/api/analytics/leads-by-stage` and `/api/leads` fetches.
- [x] 7.3 `dashboard/project/page.js` — wire `dateRange` into `/api/tasks` fetch.
- [x] 7.4 `dashboard/growth/page.js` — wire `dateRange` into `/api/analytics/monthly-growth`, `retention`, `region-growth` fetches.

## 8. Wire ExportDropdown — All Dashboards

- [x] 8.1 `revenue-summary/page.js` — build `exportConfig()` returning `{title, subtitle, kpis, tables}`. Pass `onExportPdf` and `onExportExcel` props to existing `<ExportDropdown />`.
- [x] 8.2 `growth/page.js` — same pattern. Tables: Revenue Growth Overview.
- [x] 8.3 Add `<ExportDropdown />` to `sales-overview/page.js` (currently has only DateRangePicker in header). Wire it.
- [x] 8.4 Add `<ExportDropdown />` to `executive/page.js` and wire it.
- [x] 8.5 Add `<ExportDropdown />` to `dashboard/deals/page.js`, `leads/page.js`, `project/page.js` and wire all 3.

## 9. Activity Log Integration — Deal CRUD

- [x] 9.1 `src/app/api/deals/route.js` POST — after `prisma.deal.create`, log `DEAL_CREATED` with details `"Deal '${deal.name}' created in pipeline ${deal.pipeline}"`.
- [x] 9.2 `src/app/api/deals/[id]/route.js` PUT — diff `existing.stage` vs new stage. If stage changed, log `DEAL_STAGE_CHANGED` with details `"Deal '${deal.name}' moved from ${oldStage} to ${newStage}"`. Otherwise log `DEAL_UPDATED`.
- [x] 9.3 `src/app/api/deals/[id]/route.js` DELETE — log `DEAL_DELETED` with details `"Deal '${deal.name}' deleted"` BEFORE the delete call (so we still have the name).

## 10. Activity Log Integration — Lead CRUD

- [x] 10.1 `src/app/api/leads/route.js` POST — log `LEAD_CREATED`.
- [x] 10.2 `src/app/api/leads/[id]/route.js` PUT — diff status; log `LEAD_STATUS_CHANGED` if status changed, else `LEAD_UPDATED`.
- [x] 10.3 `src/app/api/leads/[id]/route.js` DELETE — log `LEAD_DELETED` before delete.
- [x] 10.4 `src/app/api/leads/[id]/convert/route.js` POST — inside the existing transaction, also create an activity row `LEAD_CONVERTED` with details `"Lead '${lead.name}' converted to client ${client.clientName} (${client.clientShortCode})"`.

## 11. Polish & Verify

- [x] 11.1 Run `npx next build` and fix any new ESLint warnings or prerender errors.
- [x] 11.2 Smoke test PDF export: open Sales Overview → click Export → PDF → verify a `Sales Overview.pdf` downloads and renders KPIs + Recent Invoices table cleanly.
- [x] 11.3 Smoke test Excel export: same flow → Excel → verify `.xlsx` opens with Summary sheet + Recent Invoices sheet.
- [x] 11.4 Smoke test date filter: pick a narrow window on Deals Dashboard → confirm the stage charts and recent table re-fetch.
- [x] 11.5 Smoke test activity log: create a deal → check that an `Activity` row exists with `dealId` set and action `DEAL_CREATED`. Update the stage → verify a `DEAL_STAGE_CHANGED` row.
- [x] 11.6 Convert a lead → verify `LEAD_CONVERTED` activity row exists with the right details string.
