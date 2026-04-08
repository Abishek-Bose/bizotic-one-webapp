## Architectural Overview

### Layered structure (additions)

```
prisma/schema.prisma                              ← +2 models, +3 enums
src/app/api/deals/                                ← CRUD
src/app/api/leads/                                ← CRUD + convert
src/app/api/analytics/                            ← +5 routes
src/app/(admin)/admin/deals/                      ← list / new / [id]
src/app/(admin)/admin/leads/                      ← list / new / [id]
src/app/(admin)/admin/dashboard/                  ← rewrite 4 stubs
src/components/Sidebar.js                         ← +2 CRM entries
```

All Phase 2 dashboard pages are thin compositions of the **existing** widget primitives from Phase 1 (`KpiStatCard`, `DateRangePicker`, `RevenueTrendChart`, `PipelineStagesChart`, `DonutBreakdown`, `StageCardWithFilters`, `DataTableCard`, `ExportDropdown`, `DashboardGridLayout`). No new widgets. The whole point of Phase 1's primitive-first approach was so Phase 2 could be ~80 lines per dashboard.

### Prisma schema additions

```prisma
enum DealStage {
  PROSPECTING
  QUALIFICATION
  PROPOSAL
  NEGOTIATION
  CLOSING
  WON
  LOST
}

enum DealPipeline {
  SALES
  MARKETING
  EMAIL
  CHATS
  OPERATIONAL
}

enum LeadStatus {
  NEW
  CONTACTED
  QUALIFIED
  PROPOSAL
  NEGOTIATION
  CONVERTED
  LOST
}

model Deal {
  id                 String       @id @default(cuid())
  name               String
  value              Float        @default(0)
  stage              DealStage    @default(PROSPECTING)
  pipeline           DealPipeline @default(SALES)
  probability        Int          @default(0)  // 0-100
  tags               String?
  ownerId            String
  clientId           String?
  expectedCloseDate  DateTime?
  description        String?
  closedAt           DateTime?    // set when stage = WON or LOST
  createdAt          DateTime     @default(now())
  updatedAt          DateTime     @updatedAt
  owner              User         @relation("DealOwner", fields: [ownerId], references: [id])
  client             Client?      @relation(fields: [clientId], references: [id])
}

model Lead {
  id                  String      @id @default(cuid())
  name                String
  company             String?
  phone               String?
  email               String?
  status              LeadStatus  @default(NEW)
  source              String?
  notes               String?
  assignedToId        String?
  convertedToClientId String?     @unique
  convertedAt         DateTime?
  createdAt           DateTime    @default(now())
  updatedAt           DateTime    @updatedAt
  assignedTo          User?       @relation("LeadAssignee", fields: [assignedToId], references: [id])
  convertedToClient   Client?     @relation("LeadToClient", fields: [convertedToClientId], references: [id])
}
```

**Required `User` model edits** — add back-relations:
```prisma
deals         Deal[]         @relation("DealOwner")
leadsAssigned Lead[]         @relation("LeadAssignee")
```

**Required `Client` model edits** — add back-relations:
```prisma
deals         Deal[]
convertedFrom Lead?          @relation("LeadToClient")
```

### Migration strategy

Use `npx prisma db push` (NOT `prisma migrate dev`). This is consistent with the Phase 1 fix for the SQLite-era `migration_lock.toml` mismatch. Schema changes are purely additive (new tables, new enums, new optional FK) so `db push` is safe and won't touch existing data.

After `db push`, the dev server **must be fully restarted** (`Ctrl+C` then `npm run dev`) so the regenerated `@prisma/client` is loaded fresh — same gotcha that bit us during Phase 1 GST detail work.

### CRUD API surface

| Route | Methods | Purpose |
|---|---|---|
| `/api/deals` | GET (list), POST (create) | List with `?stage=`, `?pipeline=`, `?ownerId=`, `?search=`, `?page=`, `?limit=`. Create requires `name, value, stage, pipeline, ownerId`. |
| `/api/deals/[id]` | GET, PUT, DELETE | Standard single-resource. PUT can change `stage` (and sets `closedAt` if WON/LOST). |
| `/api/leads` | GET (list), POST (create) | List with `?status=`, `?source=`, `?search=`, `?page=`, `?limit=`. Create requires `name`. |
| `/api/leads/[id]` | GET, PUT, DELETE | Standard single-resource. |
| `/api/leads/[id]/convert` | POST | Body: `{ bdmId, clientShortCode, billingAddress?, ... }`. Creates a `Client` linked back to the lead via `convertedToClientId`, marks lead status `CONVERTED`, sets `convertedAt`. |

All write operations are `admin`-only. Reads are open to `admin` + `bdm`.

### Analytics API surface (5 new)

| Route | Returns | Notes |
|---|---|---|
| `GET /api/analytics/deals-by-stage?pipeline=` | `[{stage, count, value}]` for all 7 stages | Optional pipeline filter |
| `GET /api/analytics/leads-by-stage` | `[{status, count}]` for all 7 statuses | |
| `GET /api/analytics/retention?days=90` | `{retained, churned, retentionPct, churnPct}` | "Retained" = client created > N days ago and still has activity (task/invoice/payment) within N days |
| `GET /api/analytics/region-growth` | `[{state, clientCount, revenue}]` | Top 10 by client count |
| `GET /api/analytics/monthly-growth?year=` | `[{month, revenue, growthPct, newCustomers, conversionPct}]` | 12 months for given calendar year |

All admin-only. Standard `{ data }` shape for consistency with Phase 1.

### Per-Phase-2-page composition

| Page | KPI cards | Main chart | Side widget | Stage block | Table |
|---|---|---|---|---|---|
| **Deals Dashboard** | (none — header + DateRangePicker only) | (none) | (none) | 4 × `StageCardWithFilters`: "Deals By Stage" / "Lost Deals Stage" / "Won Deals Stage" / "Deals By Year". Each wraps a small `BarChart` from `/api/analytics/deals-by-stage` filtered by pipeline | `DataTableCard` "Recently Created Deals" with Last 15 / Last 30 days tabs. Cols: Deal Name / Stage / Value / Owner / Status |
| **Leads Dashboard** | (none) | (none) | (none) | 3 × `StageCardWithFilters`: "Leads By Stage" / "Lost Leads Stage" / "Won Leads Stage" | `DataTableCard` "Recently Created Leads" — Cols: Lead Name / Company / Phone / Status / Assigned To |
| **Project Dashboard** | (none) | (none) | (none) | 3 × `StageCardWithFilters` (using **Tasks** as the data source — no `Project` model): "Projects By Stage" / "Lost Projects Stage" / "Won Projects Stage" | `DataTableCard` "Recent Projects" — Cols: Name / Client / Priority / Due Date. CTA "Add Project" → routes to `/admin/tasks` (existing flow) |
| **Growth Dashboard** | Total Revenue Growth, Conversion Rate, New Customers, Monthly Growth % (all from `/api/analytics/monthly-growth`) | `RevenueTrendChart` "Growth Trend" (line) | `DonutBreakdown` "Retention" from `/api/analytics/retention` | `PipelineStagesChart` bars variant "Region-wise Growth" from `/api/analytics/region-growth` | `DataTableCard` "Revenue Growth Overview" from `/api/analytics/monthly-growth` — Cols: Period / Customers / Conversion / Revenue / Growth / Status |

### Data-entry pages (admin/deals & admin/leads)

These follow the **existing tasks page pattern** (form modal in same page, list with filters and search, pagination) so they feel native:

**Deals**:
- `/admin/deals` — list with filters (stage, pipeline, owner), search, paginated table, "Create Deal" button
- `/admin/deals/new` — full-page form (or modal) — fields: name*, value*, stage, pipeline, probability slider, owner select, client select (optional), expected close date, tags (comma-separated), description
- `/admin/deals/[id]` — detail view + edit form. Stage transitions via dropdown. WON/LOST sets `closedAt` automatically.

**Leads**:
- `/admin/leads` — list with filters (status, source), search, paginated table, "Create Lead" button
- `/admin/leads/new` — form fields: name*, company, phone, email, status, source, assigned-to, notes
- `/admin/leads/[id]` — detail view + edit form + **"Convert to Client"** button. Convert opens a modal asking for `clientShortCode` (required, unique), `bdmId` (required), and optional billing/shipping address; on submit calls `/api/leads/[id]/convert`.

### Sidebar additions

Insert two new entries in the CRM section of `adminSections` (between `Clients` and `Tasks`, since deals/leads are upstream of tasks in the funnel):

```js
{ href: '/admin/deals', label: 'Deals', icon: Briefcase },
{ href: '/admin/leads', label: 'Leads', icon: UserPlus },
```

`Briefcase` and `UserPlus` need to be added to the `lucide-react` import block at the top of `Sidebar.js`.

### What we're explicitly NOT solving in Phase 2

- **Backend date filtering** — `DateRangePicker` keeps emitting `{from, to}` but the new analytics endpoints (and existing ones) ignore the params unless they already support them. Adding range filtering uniformly is Phase 3.
- **Real PDF/Excel export** — `ExportDropdown` stays a `console.warn`. Phase 3.
- **Lead → Deal conversion** — only Lead → Client is supported. If you want a "Convert Lead to Deal" flow that opens the deal form pre-filled, that's a follow-up.
- **Kanban view for deals** — list view only. A drag-drop kanban grouped by `stage` is the obvious next ask but is its own scope.
- **Activity log integration** — CRUD operations on Deal/Lead don't write to the existing `Activity` model. If you want audit trail, add it as a follow-up (handful of `prisma.activity.create` calls).

### Open questions for the user (please confirm before implementation)

1. **Lead conversion fields** — when converting a lead to a client, what fields are *required* on the new client beyond `clientShortCode` and `bdmId`? The existing `Client` model only requires `clientName` (taken from lead.name), `clientShortCode` (admin types in), and `bdmId` (admin picks). Everything else (gstin, billingAddress, etc.) is optional. Is this minimal flow OK, or do you want a full client form during conversion?
2. **Deal owner** — should `ownerId` be restricted to a specific role (e.g., only `bdm` and `team_leader`), or any user including `admin`?
3. **Task → Project mapping** — Project Dashboard reuses Tasks. The "stages" for projects come from `Task.status` with the same mapping I used in the Executive Dashboard funnel (`ASSIGNED → Prospecting`, etc.). Acceptable, or do you want a different stage taxonomy for projects (e.g., "Planning / In Progress / Review / Done")?
4. **Region-wise Growth** — uses `Client.state`. Many existing clients may not have a `state` populated. Is showing "Unknown" as a bucket OK, or should we omit clients without state?
