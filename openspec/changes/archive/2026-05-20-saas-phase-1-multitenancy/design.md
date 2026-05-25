## Context

Bizotic One CRM today is a single-org deployment. Every row in Neon Postgres belongs to one implicit company. Auth is JWT-in-cookie: `signToken`/`verifyToken` in `src/lib/jwt.js` use `jsonwebtoken` (Node runtime); `src/proxy.js` re-verifies with `jose` (Edge runtime). `getAuthUser()` returns the decoded JWT payload directly. `src/lib/prisma.js` exports a single `PrismaClient` with the Neon adapter. There are ~60 Prisma models; the bulk (`Client`, `Task`, `Invoice`, `Deal`, `Lead`, `Activity`, `Attendance`, `GstFilingEntry`, `GstNoticeEntry`, `AccountingClient`, etc.) are tenant-scoped business data, while a few (`Role`, `Permission`, `RolePermission`) are RBAC config and a handful are global.

To sell to many firms, every business row must belong to an `Organization`, and every query must be scoped to the caller's org. The migration is high-risk because a single unscoped query is a cross-tenant data leak.

## Goals / Non-Goals

**Goals:**
- Shared-schema, row-level multi-tenancy: one `Organization` per customer firm, `organizationId` on all tenant-scoped models.
- Centralized enforcement so a forgotten `where` clause cannot leak data.
- Self-serve signup that provisions an org + first `org-owner` + verified email, plus an onboarding wizard.
- Razorpay subscription billing with plan-based limits, including GST notice-fetch credit metering.
- A public marketing surface that doesn't require auth.
- A safe migration that backfills all existing data into one default org with zero data loss.

**Non-Goals:**
- DB-per-tenant isolation (we use row-level scoping on shared schema).
- Phase 2+ items: WhatsApp OTP, mobile/PWA, client portal, Tally import, SEO content.
- Reworking the existing role groups beyond adding `org-owner` and org scoping.

## Decisions

### 1. Shared-schema row-level tenancy (not DB-per-tenant)
Add `organizationId String` (FK to `Organization`, indexed) to every tenant-scoped model. RBAC config models (`Role`, `Permission`, `RolePermission`) become org-scoped too, because each firm manages its own roles; global catalog rows (`Permission` definitions) stay global and are seeded per-org via `seedRbac()`.
- **Why:** ~60 models, JS (not TS), Neon serverless. DB-per-tenant multiplies connection/migration overhead and Neon branch cost. Row-level scoping is the standard SaaS default and keeps one migration history.
- **Alternative considered:** Postgres RLS policies. Rejected for now — Prisma 7 + Neon adapter does not set a per-request session variable cleanly, and our app already mediates all DB access through Prisma. We enforce in the app layer instead (below), and can layer RLS later as defense-in-depth.

### 2. Enforcement via a Prisma client extension, not manual `where` clauses
`src/lib/prisma.js` stays the base client. Add `src/lib/tenantPrisma.js` exporting `forOrg(organizationId)` which returns a Prisma client extended (`$extends`) with a query hook that injects `where: { organizationId }` on every `find*/count/update*/delete*/aggregate` and sets `organizationId` on `create/createMany` for tenant-scoped models. Route handlers call `const db = forOrg(user.organizationId)` instead of importing the raw client.
- **Why:** One choke point. A handler that forgets to scope still gets scoped. The raw client remains available for genuinely cross-org operations (signup, webhooks, platform admin) by explicit import — those are few and reviewable.
- **Alternative considered:** Trusting every handler to add `where: { organizationId }`. Rejected — ~63 API routes, one miss = a leak.
- **Trade-off:** The extension needs a static allow-list of tenant-scoped model names (global models like `Plan`, `Permission` are excluded). This list must be kept in sync when models are added — documented in the file and covered by a lint note.

### 3. `organizationId` travels in the JWT
Add `organizationId` (and `orgRole`) to the JWT payload at `signToken`. `getAuthUser()` returns it; `proxy.js` can read it at the edge without a DB call. `getAuthUser()` does **not** trust the cookie blindly for billing-sensitive checks — limit enforcement re-reads the org/subscription from DB.
- **Why:** Edge middleware can't query Postgres; the JWT is the only context there. Keeps proxy fast.
- **Trade-off:** Org/role changes require re-issuing the token (7-day expiry). Acceptable; we can force re-login on plan change.

### 4. Signup provisions org + owner atomically
`POST /api/auth/signup` runs a transaction: create `Organization` → create `User` (role `org-owner`, `emailVerified: false`) → `seedRbac(orgId)` → issue an email-verification token (stored hashed) → send via existing `src/lib/ses.js`. The user can log in but is gated to `/onboarding` until verified. `/onboarding` collects firm name, GSTIN, team size and starts a trial subscription (BASIC, `status: trialing`).
- **Why:** Atomic provisioning avoids half-created orgs. Reuses existing SES + RBAC seeding.

### 5. Razorpay Subscriptions (not one-time orders)
New models: `Plan` (global catalog: code, name, billingCycle, amount, limits JSON, razorpayPlanId), `Subscription` (per-org: planId, status, currentPeriodEnd, razorpaySubscriptionId), `BillingInvoice`, `BillingPayment`. Razorpay is the source of truth for lifecycle; `/api/billing/razorpay/webhook` reconciles `subscription.activated|charged|cancelled|paused|completed`, verified via HMAC signature and idempotent on Razorpay event id.
- **Why:** Recurring billing is Razorpay's Subscriptions product; webhooks keep our state in sync regardless of client-side drop-off.
- **Naming:** `BillingInvoice`/`BillingPayment` (not `Invoice`/`Payment`) to avoid colliding with the existing customer-facing invoicing models.

### 6. Plan limits + GST credit ledger
`src/lib/plans.js` exports `PLAN_LIMITS` (users, workboards, gstFetchCredits per tier). Helpers `assertCanAddUser(org)`, `assertCanCreateWorkboard(org)`, `assertGstCredit(org)`. GST metering: a `GstApiCall` log row is written and an org credit counter decremented inside `src/lib/mastersIndia.js` wrappers (`trackReturns`, `searchGstin`); at zero balance the call throws a tagged `PLAN_LIMIT_GST_CREDITS` error that handlers surface as a friendly upsell. `DashboardShell` shows seats used / credits remaining.
- **Why:** Mirrors WebLedger's notice-fetch credit model and turns a real per-call cost into a metered quota.

### 7. Marketing route group, `/` no longer force-redirects
New `(marketing)` route group renders public pages with their own layout (no `DashboardShell`, no auth). `src/app/page.js` becomes the landing page. `proxy.js` matcher and logic updated to allow `/`, `/pricing`, `/features`, `/about`, `/security`, `/signup`, `/verify`, and static marketing assets without a token.

## Risks / Trade-offs

- **Cross-tenant data leak from a missed scope** → Centralized Prisma extension is the primary control; raw-client imports are grep-auditable; add a smoke test that asserts a query from org A returns zero rows of org B.
- **Backfill migration on ~40 tables** → Single transactional data migration: create one "Default Organization", set `organizationId` to it on every existing row, then add the `NOT NULL` constraint. Must run before scoping goes live. Rollback = drop the columns (data preserved). Note the repo gotcha: `migration_lock.toml` says sqlite, so `prisma migrate dev` errors (P3019); use `prisma db push` for dev iteration and write the production backfill as an explicit SQL migration.
- **Extension model allow-list drift** → New tenant-scoped models silently unscoped if not added to the list. Mitigation: list lives next to the schema, documented; periodic audit; default-deny posture (unknown models treated as tenant-scoped is unsafe for global models, so we explicitly enumerate global ones and treat the rest as scoped).
- **JWT staleness on plan/role change** → Re-issue token on change; enforce billing limits against live DB, not the cookie.
- **Razorpay webhook spoofing / double-processing** → HMAC signature verification + idempotency keyed on event id.
- **`Role`/`Permission` per-org explosion** → `seedRbac(orgId)` is idempotent; permission catalog stays global, only mappings are per-org.

## Migration Plan

1. Ship schema with `Organization` + nullable `organizationId` everywhere (no enforcement yet).
2. Run backfill: create Default Organization, set `organizationId` on all existing rows, attach existing users to it.
3. Flip `organizationId` to `NOT NULL`; deploy the Prisma tenant extension and switch handlers to `forOrg(...)`.
4. Add `organizationId`/`orgRole` to JWT; force re-login.
5. Ship billing + marketing + signup behind the now-tenant-safe core.

Rollback: steps are additive until step 3; reverting drops columns and the extension, leaving data intact.

## Open Questions

- Do existing internal users migrate into the Default Organization on a paid plan or grandfathered "internal" plan? (Assumption: grandfathered ENTERPRISE-equivalent, no Razorpay subscription.)
- Are `Role`/`Permission` truly per-org, or do all orgs share the same role catalog with only memberships differing? (Assumption: per-org mappings, global permission catalog.)
- GST credit overage: hard block vs. allow + bill later? (Assumption: hard block in Phase 1.)
