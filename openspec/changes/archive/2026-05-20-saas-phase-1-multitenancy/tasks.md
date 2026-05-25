## 1. Tenancy schema (additive, nullable)

- [x] 1.1 Add `Organization` model to `prisma/schema.prisma` (id, name, slug unique, gstin, teamSize, gstCreditBalance, createdAt) and a relation back from `User`
- [x] 1.2 Add `organizationId String?` (nullable for now) + `@@index([organizationId])` to every tenant-scoped model; per-org `@@unique` scoping on previously-global uniques (Client.clientShortCode, Item.itemCode/taskCategory, Invoice.invoiceNumber, Team.name, NetPriceQuote.quoteNumber, Role.key, Holiday(name,date), McaFormDeadline, TaskCategoryDeadline, AccountingClient.clientShortCode, ItemCategory/ItemUnit.name, User.employeeId). FK declared in SQL migration, not as Prisma relation, to avoid 55 back-relations. OfficeLocation/HiddenNavSection converted from singletons to per-org.
- [x] 1.3 Annotated global (non-scoped) models explicitly: `Permission` catalog and `Plan` stay global. Documented the global list + per-org uniqueness policy in a comment block above `Organization`.
- [x] 1.4 Added `emailVerified Boolean @default(false)`, `orgRole String?` to `User`; added `EmailVerificationToken` model (userId, tokenHash unique, expiresAt)
- [x] 1.5 `npx prisma db push` + `generate` run against Neon (user ran it; unique-constraint warnings were safe — NULL org rows are distinct)

## 2. Backfill migration

- [x] 2.1 Wrote `prisma/migrations/manual/backfill_default_org.sql`: creates one internal "Default Organization" on a free ENTERPRISE plan + ACTIVE subscription, backfills `organizationId` on all 58 scoped tables (loop), sets `orgRole='org-owner'` for current admins, marks existing users verified, and adds FK constraints (idempotent guards).
- [x] 2.2 Backfill run via `scripts/run_backfill.js` — 8 rows scoped to org-default, admin promoted to org-owner, 60 FK constraints added
- [ ] 2.3 (Optional hardening) Flip `organizationId` to non-null in `schema.prisma`, `db push`, regenerate, restart. Deferred — nullable + app-layer scoping + FK is sufficient for Phase 1; non-null flip is a destructive migration best done once data is confirmed clean.

## 3. Tenant-scoped Prisma access layer

- [x] 3.1 `src/lib/tenantModels.js` — `GLOBAL_MODELS` + `isTenantModel(name)`
- [x] 3.2 `src/lib/tenantPrisma.js` — `forOrg(organizationId)` `$extends` hook (injects org where, stamps create/createMany incl. nested writes)
- [x] 3.3 `scripts/test_tenant_isolation.js` — 8/8 cross-tenant checks pass against real Postgres
- [x] 3.4 API handler sweep — see tasks 10.1–10.4 (~150 handlers converted)
- [x] 3.5 Raw `prisma` usages audited during the sweep; raw client kept only for global models / unauthenticated routes (cron, webhook, public token, S3)

## 4. Auth + JWT + edge gate

- [x] 4.1 `signToken` in login route now includes `organizationId` and `orgRole`
- [x] 4.2 `getAuthUser()` returns the full payload (org fields flow through); added `isOrgOwner()` to `src/lib/roles.js`. New owners are `role:'admin'` + `orgRole:'org-owner'` so existing admin-gated pages keep working.
- [x] 4.3 `src/proxy.js`: marketing/signup/verify routes are public (kept out of the matcher); `/onboarding` added to matcher + auth-gated.
- [x] 4.4 `/` handled by `(marketing)/page.js` server-side: authed users redirect to dashboard, others see the landing page.

## 5. Public signup + onboarding

- [x] 5.1 `POST /api/auth/signup`: transactional Organization + `org-owner` User + verification token; `seedRbac(orgId)` after; verification email via `src/lib/email.js` (SES)
- [x] 5.2 `GET /api/auth/verify/[token]` marks `emailVerified` and redirects to login
- [x] 5.3 `seedRbac(organizationId)` scopes Role/RolePermission per org; Permission catalog stays global. Both callers updated.
- [x] 5.4 `/signup` page (firm name, name, email, password) matching login styling
- [x] 5.5 `/onboarding` page + `POST /api/onboarding` saves firm name/GSTIN/team size and starts a BASIC 14-day trial
- [x] 5.6 New owners routed to `/onboarding` via the login response `onboardingRequired` flag (LoginForm honors it)

## 6. Billing models + Razorpay

- [x] 6.1 Added `Plan`, `Subscription`, `BillingInvoice`, `BillingPayment`, `WebhookEvent`, `GstApiCall` models + `PlanCode`/`BillingCycle`/`SubscriptionStatus` enums to schema. (`db push`/generate happens in 1.5.)
- [x] 6.2 Razorpay integrated via REST API + crypto HMAC (no SDK dependency needed); env vars added to `.env` (placeholders) and CLAUDE.md
- [x] 6.3 `src/lib/razorpay.js` (REST helpers + webhook verify) and `src/lib/plans.js` (`PLAN_LIMITS`/`PLAN_PRICING`, monthly+annual)
- [x] 6.4 `scripts/seed_plans.js` upserts all 8 plan rows; creates Razorpay plans when keys present. Ran — local catalog seeded.
- [x] 6.5 `POST /api/billing/checkout` (org-owner only) creates a Razorpay subscription, returns subscriptionId + keyId
- [x] 6.6 `POST /api/billing/razorpay/webhook`: HMAC-verified, idempotent via `WebhookEvent`, handles activated/charged/cancelled/paused/completed, writes BillingInvoice/Payment, resets credits

## 7. Plan enforcement + GST credit metering

- [x] 7.1 `src/lib/plans.js`: `assertCanAddUser`, `assertCanCreateWorkboard`, `getUsage`, `consumeGstCredit`, `resetGstCredits` (all read live DB)
- [x] 7.2 `assertCanAddUser` wired into `POST /api/users`; returns 402 + upgrade message at the seat limit. User creation now sets `organizationId` + per-org employeeId.
- [x] 7.3 `GstApiCall` model + per-org counters; `trackReturns`/`searchGstin` accept an optional meter context that logs + decrements (allow + accrue overage at zero, per decision)
- [x] 7.4 `resetGstCredits` called on `subscription.activated`/`charged` in the webhook
- [x] 7.5 `PlanUsageBadge` (fed by `GET /api/billing/usage`) mounted in `DashboardShell` showing plan, seats, GST credits

## 8. Marketing site

- [x] 8.1 `(marketing)` route group with its own auth-free `layout.js` (nav + footer, no DashboardShell)
- [x] 8.2 Landing page `(marketing)/page.js`: hero, screenshot frame, dual CTAs, stats, features, CTA, server-side authed→dashboard redirect
- [x] 8.3 `/pricing`: monthly/annual toggle, 4 plan cards (Business = Most popular), included-features grid, CTAs to `/signup`
- [x] 8.4 `/features`, `/about`, `/security` pages
- [ ] 8.5 Capture real dashboard screenshots + 60-90s walkthrough video into `public/` — **USER: landing references `/public/dashboard-preview.png`**

## 9. Verification

- [x] 9.1 Tenant isolation smoke test (`scripts/test_tenant_isolation.js`) — all 8 checks PASS against real Postgres
- [ ] 9.2 Manual E2E: signup → verify email → onboarding → trial → Razorpay upgrade → webhook — **USER: needs SES + Razorpay test keys**
- [ ] 9.3 Manual: GST credit overage behaviour — **USER: needs Masters India + a non-internal org**
- [ ] 9.4 Manual: marketing routes public; authed `/` redirect — quick to verify in dev
- [x] 9.5 `npm run build` passes. `npm run lint`: new files clean (only the repo's pre-existing `<img>`/hooks warnings remain).

## 10. Tenant handler sweep (was 3.4/3.5) — IN PROGRESS

- [x] 10.1 `src/app/api/clients/route.js` converted to `forOrg(user.organizationId)` as the canonical reference
- [x] 10.2 `POST /api/users` and `seedRbac` callers (roles, permissions) scoped to org
- [x] 10.3 Converted ~150 `src/app/api/**` handlers to `forOrg(user.organizationId)` via 6 parallel agents (CRM, billing/invoices, GST/accounting, HR/team, comms/users, analytics). GST sync routes now pass a meter context to `trackReturns`/`searchGstin`. Skipped (correctly left on raw `prisma`): cron jobs, the Razorpay webhook, public token/PDF routes, and pure-S3 routes that touch no DB.
- [x] 10.4 Fixes after the sweep: `createNotification`/`createNotifications` now stamp `organizationId`; `users` GET scoped; `tenantPrisma` extension extended to stamp `organizationId` on nested `create`/`createMany` (invoice/quote line items). Build passes; isolation test passes.
- [ ] 10.5 (Follow-up) Spot-review flagged spots: `office-location` read-then-write (non-atomic), nested-write stamping in production data, and confirm no handler still needs raw SQL org filters. Backfill `organizationId` on any pre-existing `InvoiceItem`/`NetPriceQuoteItem`/`Notification` rows that were created with null org before this change (the manual backfill SQL already covered existing rows).
