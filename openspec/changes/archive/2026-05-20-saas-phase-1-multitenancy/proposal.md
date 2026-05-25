## Why

Bizotic One CRM is functionally complete (50+ modules: CRM, GST, invoicing, HR) but is built as a single-org internal tool — `src/app/page.js` redirects straight to `/login`, users are created only by admins, and there is no organization scoping, billing, or marketing surface. To sell it as a SaaS to CA/accounting firms (the way WebLedger does), it must become multi-tenant, self-serve, and paid. The riskiest part is data isolation: without organization scoping, one firm could read another firm's clients, invoices, and GST data.

## What Changes

- **Multi-tenancy** — new `Organization` model; add `organizationId` to every tenant-scoped Prisma model; `getAuthUser()` resolves and attaches `organizationId`; a centralized Prisma query layer enforces org scoping so a missing filter cannot leak data. New `org-owner` role. **BREAKING**: every existing record must be backfilled into a default Organization.
- **Public signup** — `POST /api/auth/signup` creates an Organization + first `org-owner` user + SES email verification; `/onboarding` wizard collects firm name, GSTIN, team size; `src/proxy.js` allows unauthenticated access to marketing + signup routes.
- **Razorpay billing** — `Plan`, `Subscription`, `BillingInvoice`, `BillingPayment` models; Razorpay Subscriptions integration; webhook handler; seeded plans BASIC/STANDARD/BUSINESS/ENTERPRISE with monthly + annual cycles.
- **Plan enforcement + GST credit metering** — `src/lib/plans.js` defines per-tier limits (users, workboards, GST notice-fetch credits); every Masters India `trackReturns`/`searchGstin` call is logged and decrements a per-org credit balance; actions are blocked at the limit; usage is shown in `DashboardShell`.
- **Marketing site** — new `(marketing)` route group: landing page (real dashboard screenshot + walkthrough video), `/pricing` (monthly/annual toggle + feature comparison table), `/features`, `/about`, `/security`. `/` no longer auto-redirects to `/login`.

## Capabilities

### New Capabilities
- `organization-tenancy`: Organization model, tenant scoping across all data, centralized enforcement, default-org backfill, org-owner role.
- `public-signup`: self-serve org+user creation, SES email verification, onboarding wizard, proxy route allow-list.
- `subscription-billing`: plans, Razorpay subscription lifecycle, webhooks, billing records.
- `plan-enforcement`: per-tier limits, GST notice-fetch credit ledger, enforcement and usage surfacing.
- `marketing-site`: public landing, pricing, features, about, security pages.

### Modified Capabilities
- (none — no existing capability specs in `openspec/specs/`.)

## Impact

- **Schema**: `prisma/schema.prisma` — new models + `organizationId` FK/index on ~40 existing models; a data migration to backfill a default org.
- **Auth**: `src/lib/auth.js` (`getAuthUser`), `src/lib/roles.js` (new `org-owner`), `src/proxy.js` (route gating).
- **DB access**: `src/lib/prisma.js` — add a tenant-scoping Prisma extension; all `src/app/api/**` handlers route through it.
- **GST**: `src/lib/mastersIndia.js` — wrap calls with credit metering.
- **New code**: `src/app/(marketing)/**`, `src/app/api/auth/signup`, `src/app/api/billing/**`, `src/lib/plans.js`, `src/lib/razorpay.js`.
- **Dependencies**: add `razorpay`. **Env**: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`.

## Non-goals

- Mobile app / PWA, client portal, Tally importer, SEO content, WhatsApp OTP demo flow (Phase 2+).
- Per-tenant database isolation (we use shared-schema row-level scoping, not DB-per-tenant).
- Migrating role-locked route groups into `(shared)` beyond what tenancy requires.
