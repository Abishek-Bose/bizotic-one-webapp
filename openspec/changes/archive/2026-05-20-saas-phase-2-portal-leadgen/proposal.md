## Why

Phase 1 made Bizotic One a working multi-tenant SaaS (signup, billing, scoped data). Phase 2 improves the **selling motion** and adds a **moat**: capture inbound demand the way the market expects (WhatsApp), convert trials into paying firms (activation + drip), and give firms a reason to stay (a branded portal their own clients log into). All three build on Phase 1 primitives (`forOrg` scoping, SES, S3, cron pattern) without weakening tenant isolation.

## What Changes

- **WhatsApp-OTP demo capture** — public `/contact` page + "Book a demo" modal (name, phone +91, firm size, product). `POST /api/demo-request` creates a `DemoRequest` (global lead, no org yet) and sends a 6-digit OTP via a new provider-agnostic `src/lib/whatsapp.js` (no-op + graceful fallback when unconfigured, never throws). On verify → mark verified + notify sales (WhatsApp + SES). Admin-only triage page. Add a basic `/solutions` page (already linked in the marketing nav).
- **Trial onboarding & email drip** — a first-run onboarding checklist in `DashboardShell` (add first client, sync first GSTIN, send first invoice) derived from live data + a dismiss flag; an SES drip (day-0 welcome, day-1 GSTIN, day-3 team, day-7 status, trial-ending) driven by a new cron route `api/cron/trial-emails` (key-gated), each email sent at most once via a `SentEmail` idempotency log.
- **Client portal** — a separate `/portal` lane where a firm's **own clients** log in (passwordless email OTP tied to a `Client` in an org) via a dedicated `portal_token` cookie, gated in `proxy.js`. Staff enable portal access + send an invite (SES). Portal pages (scoped to that client + org): service status (GST filings + tasks, read-only), invoices (list + PDF), documents (S3 upload/download). **BREAKING**: `proxy.js` matcher + auth logic expand to cover `/portal/*` and `/contact`.

## Capabilities

### New Capabilities
- `demo-lead-capture`: public demo request + WhatsApp OTP verification + sales notification + admin triage; `/contact` and `/solutions` pages.
- `trial-activation`: onboarding checklist + trial email drip (cron-driven, idempotent).
- `client-portal`: parallel client-facing auth lane, portal invites, and read-mostly portal pages scoped to one client within one org.

### Modified Capabilities
- (none — Phase 1 capabilities are unchanged; portal auth is additive and must not alter `organization-tenancy` staff scoping.)

## Impact

- **Schema** (`prisma/schema.prisma`): new `DemoRequest` (global), `SentEmail` (idempotency), `ClientPortalUser` + portal OTP/session fields, `ClientDocument` (portal uploads); `organizationId` on the tenant-scoped additions.
- **New libs**: `src/lib/whatsapp.js`, `src/lib/portalAuth.js` (portal JWT/cookie, `getPortalUser()`).
- **Auth/proxy**: `src/proxy.js` gains `/portal/*` (portal token) + `/contact` (public) handling; `src/lib/email.js` gains drip + invite templates.
- **New routes**: `(marketing)/contact`, `(marketing)/solutions`, `/portal/**`, `api/demo-request`, `api/demo-request/verify`, `api/cron/trial-emails`, `api/portal/**`, staff `api/clients/[id]/portal` (enable/invite).
- **Config**: `vercel.json` (cron maxDuration). **Env**: `WHATSAPP_PROVIDER`, `WHATSAPP_API_KEY`, `WHATSAPP_SOURCE_NUMBER`, `SALES_NOTIFY_EMAIL`, `SALES_WHATSAPP_NUMBER`, `PORTAL_JWT_SECRET` (or reuse `JWT_SECRET` with a portal audience claim).

## Non-goals

- PWA / native mobile, Tally importer, SEO geo-pages, WhatsApp broadcast community (later phases).
- Client portal payments (clients view invoices but don't pay through the portal in this phase).
- Replacing the existing staff auth or `forOrg` layer — the portal is a separate, more-restricted lane.
