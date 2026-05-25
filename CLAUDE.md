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

`src/app/` uses five route groups:

- `(admin)`, `(bdm)`, `(leader)`, `(member)` — role-locked pages under `/<role>/...` URLs. Each has its own `layout.js` wrapping children in `<DashboardShell role="...">`. **Adding a role-locked feature for multiple roles means duplicating pages across the relevant groups** (`(admin)/admin/holidays`, `(bdm)/bdm/holidays`, …).
- `(shared)/app/` — role-agnostic pages under `/app/...` URLs. Any authenticated user can hit them; per-route permission gating happens server-side via `userHasPermission()`. The layout (`src/app/(shared)/app/layout.js`) resolves the role from the JWT cookie server-side and passes it to `<DashboardShell>` so the sidebar paints correctly on first render (otherwise BDM users briefly see the admin UI). **Prefer this group for new cross-role features** — `clients`, `deals`, `leads`, `gst`, `gst-log`, `gst-taxpayer` already live here.

`src/proxy.js` also defines `SHARED_REDIRECTS` that 301 old role-locked URLs (e.g. `/admin/deals` → `/app/deals`, `/bdm/clients` → `/app/clients`) to the new shared paths. When migrating a feature into `(shared)`, add a redirect there instead of leaving the old route in place. Note also that `sub-admin` shares the `/admin/...` URL prefix with `admin`.

The dashboard shell (`src/components/DashboardShell.js`) provides sidebar, header, attendance check-in widget, theme customizer, global search, and toast/sidebar context — pages assume these are present.

API routes live under `src/app/api/<resource>/route.js` using Next.js Route Handlers; nested resources follow standard `[id]` segment conventions.

### Auth and authorization

Authentication is JWT-in-cookie (no next-auth despite the dependency). Three layers:

1. **Edge gate** — `src/proxy.js` (Next.js 16 renamed `middleware.js` → `proxy.js`; do not create a `middleware.js`) runs on `/admin|/bdm|/leader|/member|/app|/login`, verifies the JWT with `jose`, and redirects: missing/invalid token → `/login`, role mismatch on role-locked prefixes → `/unauthorized`, already-logged-in hitting `/login` → role dashboard. `/app/*` only requires a valid token — role-mismatch checks don't apply, and per-feature permissions are enforced inside the route handlers.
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
- **Realtime**: Pusher Channels for chat, notification bell, and team presence. Server helpers in `src/lib/pusher.js` (`triggerPusher`, never throws — Pusher outages must not break the underlying action); client setup in `src/lib/pusherClient.js`; channel/event name constants in `src/lib/pusherChannels.js` (SDK-free, safe for client imports). This replaced earlier self-hosted SSE streams (`/api/presence/stream`, `/api/notifications/stream`) that held Vercel functions open per session — **do not reintroduce long-lived SSE handlers**.

Required environment variables (see `.env`): `DATABASE_URL`, `JWT_SECRET`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, `AWS_S3_BUCKET`, `CLOUDFRONT_DOMAIN`, `SES_FROM_EMAIL`, `APP_URL`, `MASTERSINDIA_BASE_URL`, `MASTERSINDIA_USERNAME`, `MASTERSINDIA_PASSWORD`, `MASTERSINDIA_CLIENT_ID`, `MASTERSINDIA_CLIENT_SECRET`, `PUSHER_APP_ID`, `PUSHER_SECRET`, `NEXT_PUBLIC_PUSHER_KEY`, `NEXT_PUBLIC_PUSHER_CLUSTER`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` (SaaS subscription billing), `WHATSAPP_PROVIDER`, `WHATSAPP_API_KEY`, `WHATSAPP_API_URL`, `WHATSAPP_SOURCE_NUMBER`, `SALES_NOTIFY_EMAIL`, `SALES_WHATSAPP_NUMBER` (Phase 2 demo lead capture), `PORTAL_JWT_SECRET` (client portal auth; falls back to `JWT_SECRET`), `ANTHROPIC_API_KEY`, `AI_MODEL` (Phase 4 advisory AI assist; leave `ANTHROPIC_API_KEY` blank to disable AI features — they degrade gracefully via `src/lib/ai.js`'s never-throws contract).

### Cron-style endpoints

Routes under `src/app/api/cron/` (e.g. `generate-recurring`, `deadline-reminders`, `auto-checkout`) are GET handlers gated by `?key=<JWT_SECRET>` query param — invoke them from an external scheduler. They are bumped to `maxDuration: 60s` in `vercel.json`; other API routes are capped at 30s (1024 MB / 30s specifically for `api/invoices/[id]/pdf`). If you write a route that could exceed 30s, also tune `vercel.json`.

## OpenSpec workflow

This repo uses **OpenSpec** for spec-driven changes (`openspec/`, `.claude/skills/openspec-*`). Proposed changes live in `openspec/changes/<slug>/`; archived ones in `openspec/changes/archive/`. The `.claude/commands/opsx/` slash commands (`opsx:propose`, `opsx:apply`, `opsx:archive`, `opsx:explore`) and matching skills are the entry points. Use them when the user asks to plan a non-trivial change.

Note: `openspec/config.yaml` contains a stale `context:` block that mentions SQLite + Cloudinary — the actual stack is Neon Postgres + AWS S3 (see above). Do not propagate the outdated description.

## Conventions

- Server components by default; add `'use client'` only when needed.
- Tailwind utility classes; theme tokens are CSS variables (`var(--foreground)`, `var(--card-bg)`, `var(--primary)`, etc.) defined in `src/app/globals.css`. Dark mode is class-based (`.dark` on `<html>`, set by an inline script in `src/app/layout.js` before hydration).
- Toasts: use the `useToast()` hook from `@/components/Toast` rather than `window.alert`.
- File uploads return CloudFront URLs; never store raw S3 URLs that would break if the bucket moves.

## Gotchas

- **Restart the Next dev server after `prisma generate` / `db push`.** Turbopack caches the compiled `@prisma/client` in `.next/dev/...`; new fields show up as `Unknown argument …` validation errors until the server is restarted.
- **GST/Masters India API error codes** worth recognizing in `src/lib/mastersIndia.js`:
  - `code 3004` → subscription does not include this API; `commonApiGet` tags the error as `MASTERSINDIA_NOT_SUBSCRIBED` so callers can show a friendly fallback rather than a 502.
  - GSTN `error_cd: "RET13510"` ("No Record found for the provided Inputs") → tagged `MASTERSINDIA_NO_RECORDS`; `trackReturns` swallows it and returns `[]`, `searchGstin` returns `null`. Don't reintroduce throwing on no-records.
- **GSTR1/GSTR3B Regular vs QRMP is auto-detected**, not user-toggled. `src/app/api/gst-filings/sync/route.js` counts distinct GSTR3B `ret_prd` values for the FY (≤4 ⇒ QRMP). The `isQRMP` body flag is only honored as a fallback when the data is inconclusive.
- **`Filing type → variant` storage convention.** GSTR3B_QRMP rows are stored against the **quarter-start month** (Apr / Jul / Oct / Jan), matching how `GstFilingFormModal` creates them. Sync normalises portal months via `quarterStartForMonth()` before lookup/insert — preserve this when adding new QRMP-aware code.
- **Unified notifications vs transactional sends (Phase 9).** Preferable alerts (tasks, billing, leave/wfh, reports, profile, documents, filings) route through `src/lib/notify.js` so per-recipient channel preferences (`NotificationPreference`) are honoured. **Do NOT** route these through `notify()`: auth / signup verification, portal login OTP, portal invite, demo-lead sales alert, trial drip emails. They are transactional and must always deliver regardless of preferences — keep them on direct `src/lib/email.js` / `src/lib/whatsapp.js` calls.
