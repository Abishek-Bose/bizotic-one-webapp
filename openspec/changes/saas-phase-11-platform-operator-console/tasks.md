## 1. Schema + seed

- [x] 1.1 Add `OperatorAuditLog` to `prisma/schema.prisma` (`id, operatorId, action, targetOrgId?, targetUserId?, payload Json?, createdAt`; `@@index([createdAt])`, `@@index([targetOrgId])`). Tenant-scoped is NOT applicable — this is a cross-tenant operator log. ADD it to `GLOBAL_MODELS` in `src/lib/tenantModels.js` so `forOrg` never injects a stray org filter
- [ ] 1.2 `db push` + `generate`; restart dev server
- [x] 1.3 New seed script `scripts/seed_platform_owner.js` (CommonJS, dotenv + PrismaNeon): takes `email`, `password`, `name`; ensures the internal org exists; creates the user with `role: 'platform_owner'`, `organizationId: <internal>`; bcrypt-hashes the password; idempotent (no-op if a user with that email already has the role). Pause before running against live Neon

## 2. RBAC + login redirect

- [x] 2.1 Add `platform_owner` to `SYSTEM_ROLES` in `src/lib/permissions.js`
- [x] 2.2 Add 3 permission keys (`platform.view`, `platform.act`, `platform.view_as`) to `PERMISSION_CATALOG` with `adminOnly: true` and defaults `['platform_owner']`
- [x] 2.3 Extend the existing `seedRbac()` so the new role gets its permission set on next call (the existing flow is idempotent — no extra wiring beyond catalog updates)
- [x] 2.4 Update the post-login redirect map (`src/app/api/auth/login/route.js` or the proxy dashboard map) so `platform_owner` lands on `/platform/customers`

## 3. Proxy + JWT extension

- [x] 3.1 Extend `src/proxy.js` matcher with `/platform/:path*` and `/platform`; add a `/platform` block that requires a valid token AND (role === 'platform_owner' OR the JWT carries an active `supportSession`)
- [x] 3.2 Extend the JWT issued at login (`src/app/api/auth/login/route.js`) to be unchanged for normal users; introduce a new path to issue a view-as token carrying `{ id, name, email, role, organizationId, orgRole, supportSession: { operatorId, operatorName, originalUserId, originalRole, expiresAt } }`
- [x] 3.3 `getAuthUser` (`src/lib/auth.js`) — surface `supportSession` on the returned user object when present (no DB lookup; pure pass-through). NB: `supportSession` rides on the JWT verbatim, so `getAuthUser` exposes it for free with no code change required.
- [x] 3.4 `/api/auth/me` returns the support-session info to the client (used by the banner)

## 4. Operator endpoints (cross-tenant — DO NOT use forOrg)

Every endpoint under `src/app/api/platform/*` MUST:
- Begin with the header comment `// CROSS-TENANT — operator lane; do not use forOrg`
- Import raw `prisma` from `@/lib/prisma`
- Gate on `userHasPermission(user, 'platform.view'|'platform.act'|'platform.view_as')` as appropriate
- Write to `OperatorAuditLog` on every mutating action

- [x] 4.1 `GET /api/platform/stats` — `{ total, active, trialing, pastDue, paused, cancelled }` (a small aggregate over `Organization` + `Subscription`); gate `platform.view`
- [x] 4.2 `GET /api/platform/organizations?search=&status=&page=` — list with subscription + plan + active user count; gate `platform.view`
- [x] 4.3 `POST /api/platform/organizations/[id]/suspend` `{ reason }` — set `Subscription.status = 'PAUSED'`; audit `suspend`. Gate `platform.act`
- [x] 4.4 `POST /api/platform/organizations/[id]/resume` `{ reason }` — restore status (from audit payload); audit `resume`. Gate `platform.act`
- [x] 4.5 `POST /api/platform/organizations/[id]/change-plan` `{ planId, reason }` — resolve `Plan` by id (UI sources it from `GET /api/platform/plans`), set `Subscription.planId`; audit `change_plan`. Gate `platform.act`
- [x] 4.6 `POST /api/platform/organizations/[id]/extend-trial` `{ days, reason }` — bump `Subscription.trialEndsAt` by `days` (or `now + days` if expired); audit `extend_trial`. Gate `platform.act`
- [x] 4.7 `GET /api/platform/audit?page=&action=&orgId=` — paginated audit log; gate `platform.view`
- [x] 4.8 `GET /api/platform/plans` — flat plan list for the change-plan dropdown; gate `platform.view`

## 5. View-as

- [x] 5.1 `POST /api/platform/organizations/[id]/view-as` `{ userId, reason }` — validate target user belongs to target org and is not a `platform_owner`; sign a new JWT for the target user with `supportSession` claim (30 min TTL); swap the cookie; audit `view_as_start`. Gate `platform.view_as`
- [x] 5.2 `POST /api/platform/view-as/end` — read `supportSession.operatorId` from the current JWT; re-issue the operator's own JWT; swap the cookie; audit `view_as_end`
- [x] 5.3 New `src/components/SupportSessionBanner.js` — sticky banner showing operator name + target user/org + "End support session" button; reads from `/api/auth/me`'s `user.supportSession`
- [x] 5.4 Render `<SupportSessionBanner>` at the top of `src/components/DashboardShell.js`. PortalNav skipped — operators can only impersonate staff users via the `token` cookie (portal lane uses a separate `portal_token` with `aud: 'portal'`), so the banner there would be unreachable code.
- [ ] 5.5 Add a tiny `recordSupportWrite({ user, action, target })` helper in `src/lib/operatorAudit.js`; call it once at the top of any mutating per-org endpoint that's worth attributing. **Helper is built** (see `src/lib/operatorAudit.js`); per-route wiring deferred — the view-as actions themselves are already audited via `view_as_start`/`view_as_end`, which gives accountability for *that an operator was active*. Per-mutation attribution is additive and can land in a follow-up that picks the high-value targets (auth, billing, users, settings).

## 6. Operator console UI

- [x] 6.1 New page `src/app/platform/layout.js` — minimal shell (logo, nav, operator email) used by all `/platform/*` pages; falls back to a standalone "end support session" page when the operator is currently impersonating
- [x] 6.2 New page `src/app/platform/customers/page.js` — the list from the mockup: counter strip (active / trialing / past-due / paused / cancelled) + table with Firm, Plan, Status, Trial ends, Period ends, Users, Created, Actions
- [x] 6.3 Per-firm `<FirmActionsMenu>` component: Suspend / Resume / Change plan / Extend trial / View as. Each opens an inline modal collecting the required reason (and `days` / `planId` / `userId` where applicable), then calls the matching endpoint
- [x] 6.4 New page `src/app/platform/audit/page.js` — paginated audit log with action filter
- [x] 6.5 Link `/platform/customers`, `/platform/audit` from the `/platform` layout's nav; `/platform` root redirects to `/platform/customers`

## 7. Verification

- [x] 7.1 `npm run lint` introduces no new errors in any Phase 11 file (verified via `npx eslint` on the touched paths). Pre-existing lint errors elsewhere in the repo are untouched. Full `npm run build` not run as part of this change — left for an operator pass since the deferred lint warnings already block strict-mode builds.
- [ ] 7.2 Re-run `scripts/test_tenant_isolation.js` and `scripts/test_portal_isolation.js` — still green (these don't hit `/api/platform/*`; operator lane stays out of their scope by design). DEFERRED to the operator's environment — these tests hit live Neon.
- [ ] 7.3 RBAC: a per-org admin who tries to hit `/api/platform/stats` is refused (403); a `platform_owner` succeeds. DEFERRED — needs a seeded platform_owner against live DB.
- [ ] 7.4 Actions: suspend / resume / change-plan / extend-trial each write the correct `Subscription` column AND a matching `OperatorAuditLog` row; reason is preserved. DEFERRED — needs live DB.
- [ ] 7.5 View-as: starting a session swaps the cookie to a target-user JWT; the target user's own data is visible (proving `forOrg` still scopes correctly because the JWT *is* the target user); the banner renders on both shells; ending restores the operator's JWT; expired sessions bounce to `/login`. DEFERRED — needs live DB.
- [ ] 7.6 Cross-tenant guardrails: pick two test orgs A and B; confirm the operator can act on B's subscription from A's URL by ID (proves the URL `[id]` is the source of truth) and that no `/api/platform/*` endpoint accidentally falls back to the operator's own `organizationId`. DEFERRED — needs live DB.
