# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev              # Start dev server on http://localhost:3000
npm run build            # Runs `prisma generate` then `next build`
npm run start            # Run the production build
npm run lint             # ESLint (next/core-web-vitals)

npx prisma migrate dev --name <name>     # Create + apply a new migration
npx prisma migrate reset --force         # Wipe DB and re-run migrations (also runs seed if configured)
npx prisma generate                      # Regenerate the Prisma client (also runs on `postinstall` and `build`)
node src/lib/seed.js                     # Seed the default admin user (admin@youroffice.com / admin123)
```

There is no test suite configured in this repo — `npm test` is unavailable.

The Vercel build runs `prisma generate && next build` (via the `build` script). If you change `schema.prisma`, the build picks up the new client automatically; you do not need to commit `node_modules/.prisma`.

## High-level architecture

**Stack:** Next.js 16 (App Router) on React 19 with the React Compiler enabled (`next.config.mjs`), Tailwind CSS 4, Prisma 7 against Neon Postgres, AWS S3 + SES for files/email, and the Masters India "AutoTax" API for GST portal sync. Language is JavaScript (no TypeScript). The `@/*` import alias in `jsconfig.json` resolves to `src/*`.

### Route groups by role

`src/app/` uses four route groups — `(admin)`, `(bdm)`, `(leader)`, `(member)` — each containing the role's pages under `/<role>/...` URLs. Every group has its own `layout.js` that wraps children in `<DashboardShell role="...">`. **Adding a feature for multiple roles means duplicating pages across the relevant route groups**; there are repeated paths like `(admin)/admin/holidays`, `(bdm)/bdm/holidays`, etc. The dashboard shell (`src/components/DashboardShell.js`) provides sidebar, header, attendance check-in widget, theme customizer, global search, and toast/sidebar context — pages assume these are present.

API routes live under `src/app/api/<resource>/route.js` using Next.js Route Handlers; nested resources follow standard `[id]` segment conventions.

### Auth and authorization

Authentication is JWT-in-cookie (no next-auth despite the dependency). Three layers:

1. **Edge gate** — `src/proxy.js` (Next.js 16 renamed `middleware.js` → `proxy.js`; do not create a `middleware.js`) runs on `/admin|/bdm|/leader|/member|/login`, verifies the JWT with `jose`, and redirects: missing/invalid token → `/login`, role mismatch → `/unauthorized`, already-logged-in hitting `/login` → role dashboard.
2. **Route handler auth** — server-side handlers call `getAuthUser()` from `@/lib/auth`, which reads the cookie via `next/headers` and verifies with `jsonwebtoken`. Most handlers also gate with `isAdmin(user)` from `@/lib/roles`.
3. **RBAC** — fine-grained permissions are defined in `src/lib/rbac.js` (`PERMISSION_CATALOG`). `userHasPermission(user, key)` does a DB lookup via `roleRefId → RolePermission → Permission`. Special cases: role `admin` is always authorized; `sub-admin` inherits everything except permissions marked `adminOnly: true`. `seedRbac()` is idempotent and re-syncs roles/permissions/mappings.

**Client/server split for auth helpers:** `@/lib/auth` imports `next/headers` and is server-only — importing it from a client component pulls server code into the browser bundle. Pure helpers (`ADMIN_ROLES`, `isAdmin`) live in `@/lib/roles` and are safe to import from `'use client'` components.

### Database access

`@/lib/prisma` exports a single `PrismaClient` configured with the Neon serverless adapter (`@prisma/adapter-neon`). Reuse this default export — do not instantiate `PrismaClient` directly. The schema lives at `prisma/schema.prisma` (~46 models, ~1000 lines); domain enums are at the top of the file.

`prisma.config.ts` sets the schema path and migrations directory, and explicitly calls `import "dotenv/config"` because Prisma 7 no longer auto-loads `.env`.

### Domain modules

Beyond the standard CRM/HR features (clients, deals, leads, tasks, attendance, leave/wfh, daily reports, chat, calendar), there are two heavier domains:

- **Billing/Invoicing** — `Invoice`, `InvoiceItem`, `Payment`, `RecurringInvoice`, `Item`, `ItemCategory`, `ItemUnit`, `StockAdjustment`, plus PDF templates in `src/lib/templates/` and helpers in `src/lib/invoiceTemplate.js`, `invoiceLabels.js`, `invoiceNumber.js`, `einvoice.js`. Invoice generation is server-rendered to PDF via `jspdf`/`@react-pdf/renderer`.
- **Accounting / GST** — `AccountingClient`, `AccountingGstDetail`, `GstFilingEntry`, `GstSuspendEntry`, `GstNoticeEntry`, `GstDetail`. Filing types (`GstFilingType` enum) include monthly/QRMP variants of GSTR1 and GSTR3B; quarter-start dates are the canonical month for QRMP rows. The GST portal integration goes through `src/lib/mastersIndia.js` (Masters India OAuth + `/commonapis/trackReturns` + `/commonapis/searchgstin`); the access token is cached in module memory.

### External services

- **Postgres**: Neon serverless (`@neondatabase/serverless` + `@prisma/adapter-neon`). Connection via `DATABASE_URL`.
- **Files**: AWS S3 (`@aws-sdk/client-s3`) with presigned URLs (`@aws-sdk/s3-request-presigner`); served through CloudFront (`CLOUDFRONT_DOMAIN`). Helpers in `src/lib/s3.js`.
- **Email**: AWS SES (`@aws-sdk/client-ses`). Helpers in `src/lib/ses.js` and `src/lib/email.js`.
- **GST portal**: Masters India / AutoTax. Helpers in `src/lib/mastersIndia.js`.

Required environment variables (see `.env`): `DATABASE_URL`, `JWT_SECRET`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, `AWS_S3_BUCKET`, `CLOUDFRONT_DOMAIN`, `SES_FROM_EMAIL`, `APP_URL`, `MASTERSINDIA_BASE_URL`, `MASTERSINDIA_USERNAME`, `MASTERSINDIA_PASSWORD`, `MASTERSINDIA_CLIENT_ID`, `MASTERSINDIA_CLIENT_SECRET`.

### Cron-style endpoints

Routes under `src/app/api/cron/` (e.g. `generate-recurring`, `deadline-reminders`) are GET handlers gated by `?key=<JWT_SECRET>` query param — invoke them from an external scheduler.

## OpenSpec workflow

This repo uses **OpenSpec** for spec-driven changes (`openspec/`, `.claude/skills/openspec-*`). Proposed changes live in `openspec/changes/<slug>/`; archived ones in `openspec/changes/archive/`. The `.claude/commands/opsx/` slash commands (`opsx:propose`, `opsx:apply`, `opsx:archive`, `opsx:explore`) and matching skills are the entry points. Use them when the user asks to plan a non-trivial change.

Note: `openspec/config.yaml` contains a stale `context:` block that mentions SQLite + Cloudinary — the actual stack is Neon Postgres + AWS S3 (see above). Do not propagate the outdated description.

## Conventions

- Server components by default; add `'use client'` only when needed.
- Tailwind utility classes; theme tokens are CSS variables (`var(--foreground)`, `var(--card-bg)`, `var(--primary)`, etc.) defined in `src/app/globals.css`. Dark mode is class-based (`.dark` on `<html>`, set by an inline script in `src/app/layout.js` before hydration).
- Toasts: use the `useToast()` hook from `@/components/Toast` rather than `window.alert`.
- File uploads return CloudFront URLs; never store raw S3 URLs that would break if the bucket moves.

## Gotchas

- **Migration history is locked to sqlite, datasource is Postgres.** `prisma/migrations/migration_lock.toml` says `sqlite` (legacy from before the Neon switch), so `prisma migrate dev` errors out with P3019. For dev schema iteration use `npx prisma db push` (it applies the schema and regenerates the client without touching the migration history). The committed `prisma/dev.db` is an orphaned sqlite leftover — the live DB is Neon via `DATABASE_URL`.
- **Restart the Next dev server after `prisma generate` / `db push`.** Turbopack caches the compiled `@prisma/client` in `.next/dev/...`; new fields show up as `Unknown argument …` validation errors until the server is restarted.
- **GST/Masters India API error codes** worth recognizing in `src/lib/mastersIndia.js`:
  - `code 3004` → subscription does not include this API; `commonApiGet` tags the error as `MASTERSINDIA_NOT_SUBSCRIBED` so callers can show a friendly fallback rather than a 502.
  - GSTN `error_cd: "RET13510"` ("No Record found for the provided Inputs") → tagged `MASTERSINDIA_NO_RECORDS`; `trackReturns` swallows it and returns `[]`, `searchGstin` returns `null`. Don't reintroduce throwing on no-records.
- **GSTR1/GSTR3B Regular vs QRMP is auto-detected**, not user-toggled. `src/app/api/gst-filings/sync/route.js` counts distinct GSTR3B `ret_prd` values for the FY (≤4 ⇒ QRMP). The `isQRMP` body flag is only honored as a fallback when the data is inconclusive.
- **`Filing type → variant` storage convention.** GSTR3B_QRMP rows are stored against the **quarter-start month** (Apr / Jul / Oct / Jan), matching how `GstFilingFormModal` creates them. Sync normalises portal months via `quarterStartForMonth()` before lookup/insert — preserve this when adding new QRMP-aware code.
