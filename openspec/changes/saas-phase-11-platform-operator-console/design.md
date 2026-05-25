## Context

The app's whole tenant-isolation design rests on `forOrg(organizationId)` (`src/lib/tenantPrisma.js`) — every read/write injects an org filter, and `scripts/test_tenant_isolation.js` proves no cross-org leak. The grandfathered internal org carries `Organization.isInternal=true` (Phase 1). `Subscription` (`schema.prisma:1640`) already has `status` / `trialEndsAt` / `planId` — every operator action just writes one of those. RBAC has `PERMISSION_CATALOG` in `src/lib/permissions.js` with an `adminOnly` flag for keys even sub-admin can't get. JWT claims are extended freely (Phase 5 added `subStatus`/`trialEndsAt`; legacy tokens fall back to a DB lookup in `getAuthUser`). The proxy (`src/proxy.js`) gates route prefixes per role. None of this changes — Phase 11 adds a parallel operator lane that deliberately bypasses `forOrg` on its own endpoints, and a support-impersonation flow that issues a real per-user JWT with an extra `supportSession` claim.

## Goals / Non-Goals

**Goals:** a clean operator console where Bizotic can see every customer firm, take the four operational actions (suspend / resume / change-plan / extend-trial), impersonate a specific user for support with a clear pinned banner, and review an audit log of every cross-tenant operator action.

**Non-Goals:** billing automation beyond the four manual actions; a marketplace; per-customer custom plans (plans stay in the existing `Plan` catalog); a separate operator admin app or domain; multi-platform-owner permissions hierarchy beyond the single new role.

## Decisions

### 1. A new `platform_owner` role — distinct from per-org `admin`
`role` is a `String` on `User`, so no enum migration. Add `platform_owner` to `SYSTEM_ROLES`. The role belongs to a user whose `organizationId` is the internal org (`Organization.isInternal=true`). Three new permission keys (`platform.view`, `platform.act`, `platform.view_as`) are seeded only for that role, all `adminOnly: true` so sub-admin can't grant them. Login uses the same `/login`; the proxy maps `platform_owner` → `/platform/customers`.
- **Why:** conflating "I'm the internal org's admin" with "I'm the Bizotic platform operator" is the kind of mistake that ends in a customer-data leak the day someone makes a sub-admin of the internal org. A distinct role + adminOnly permissions makes the separation explicit and unforgeable through the existing user-permissions UI.

### 2. Operator endpoints deliberately use raw `prisma`, not `forOrg`
Every endpoint under `src/app/api/platform/*` imports `prisma` from `@/lib/prisma` directly and targets explicit `organizationId` values. They never use `forOrg` (which would inject the operator's own org as the filter — wrong for cross-tenant work). Each endpoint is annotated with a comment explaining why and is gated by `platform.act` (or `platform.view`). The org scoping comes from the URL path (`/organizations/[id]/...`) — never from JWT claims.
- **Why:** `forOrg` is the right default everywhere else; making the operator lane the explicit exception (with permission + audit) keeps the rest of the codebase safe by default. Putting cross-tenant code in a separate `/api/platform/*` namespace makes it grep-able.

### 3. The four operator actions are tiny writes against `Subscription`
- **Suspend / Resume** → `Subscription.status` to `PAUSED` / back to its prior value (recorded in the audit row).
- **Change plan** → resolve the requested `Plan` (existing global catalog), set `Subscription.planId`. Does NOT trigger any Razorpay change automatically; the operator is acknowledged to be doing this manually (audit row carries the reason).
- **Extend trial** → `Subscription.trialEndsAt = trialEndsAt + days` (or `now + days` if null).
- Each action requires a free-text `reason` saved in the audit row so the operator can explain to the customer later.
- **Why:** these are the four operations the mockup calls out, and each maps to a single column write. Razorpay sync can come later as a separate phase if needed.

### 4. View-as issues a real per-user JWT with a `supportSession` claim — never a "god mode" toggle
The operator picks `{ organizationId, userId }`. The server validates both belong to a real, active user and that user is NOT another `platform_owner`. It signs a new JWT for the target user, carrying:
```
supportSession: { operatorId, operatorName, originalUserId, originalRole, expiresAt }
```
with a 30-minute TTL. The operator's cookie is swapped to this token; `getAuthUser` and the proxy continue to treat the request as the target user (so `forOrg` still scopes correctly to the target's org — every existing tenant-scoped query just works). The `supportSession` claim is exposed by `/api/auth/me` so the UI knows to render the pinned banner.
- **Why:** the alternative — a god-mode flag that lets the operator's own session see any org — is a tenant-isolation nightmare. Issuing a real target-user JWT means the existing `forOrg` scoping does the heavy lifting; the only new code is "is there a `supportSession` claim?" for the banner and the audit hook.
- **Trade-off:** the operator can do anything the target user can do (full write). Read-only would be safer but much less useful for actual support. We compensate with: (a) every write during the session is audit-logged with the operator's id, (b) the banner is unmissable, (c) the JWT auto-expires after 30 min.

### 5. End-session restores the operator's own JWT — no state stash needed
The operator's original JWT is regenerated on demand from `originalUserId` + `originalRole` (both carried in the support claim). `POST /api/platform/view-as/end` looks up the operator user, signs a fresh JWT for them, swaps the cookie. No server-side session state to stash or expire.
- **Why:** stateless is simpler and matches how the rest of the auth lane works.

### 6. `OperatorAuditLog` is the single source of truth for cross-tenant actions
One row per: `suspend`, `resume`, `change_plan`, `extend_trial`, `view_as_start`, `view_as_end`, plus a `write_during_support` entry written by a thin middleware-style helper (`recordSupportWrite`) called from any mutating endpoint when `req.user.supportSession` is present. Includes `operatorId`, `action`, `targetOrgId`, `targetUserId?`, `payload Json`, `createdAt`. Operator console reads it paginated.
- **Why:** one log to review during a customer incident. The support-write entries are best-effort (never block the write) — they're additive transparency, not security.

### 7. UI signposting: banner everywhere, not just one page
A `<SupportSessionBanner>` is rendered at the top of `DashboardShell` (staff side) and `PortalNav` (portal side). It shows the operator's name, the target user's name + org, and a prominent "End support session" button. Fixed position, high contrast, hard to miss. Disappears immediately when the session ends.
- **Why:** the worst failure mode is forgetting you're in a support session and acting on data thinking it's your own customer doing it. Banner > all.

## Risks / Trade-offs

- **Cross-tenant lane bypassing `forOrg` is the most dangerous code we'll write** → confined to `/api/platform/*`; every endpoint has the `// CROSS-TENANT — operator lane` header; every action is audit-logged; isolation tests stay green because they never hit `/api/platform/*`. The seed script is the only way to create a `platform_owner` (no UI to grant the role).
- **View-as misuse** → 30-min hard expiry, banner everywhere, every write attributed to the operator, audit log reviewable, target user's password never seen. Can't impersonate another `platform_owner`.
- **Operator forgets they're in support session** → unmissable banner; auto-expiry; the End button is a single click.
- **JWT swap during view-as breaks the user's normal flow** → the operator session is fully restored by the End endpoint; if expiry hits mid-action, the operator is bounced to `/login` and can sign in again as themselves.
- **Schema migration on live Neon** → additive (one new table); pause at the `db push` step.
- **Razorpay drift** → change-plan/suspend operations don't touch Razorpay; the audit row captures the reason, so the operator can reconcile manually. Documented as a known trade-off; automation is a future phase.

## Migration Plan

1. Schema: add `OperatorAuditLog`; `db push` + `generate`; restart dev server.
2. RBAC: `platform_owner` role + 3 permission keys (`adminOnly: true`); existing idempotent `seedRbac()` picks them up on next call.
3. Seed: `scripts/seed_platform_owner.js` creates the first `platform_owner` against the internal org from arguments (`email`, `password`, `name`).
4. APIs: `src/app/api/platform/*` (stats, organizations list, suspend/resume/change-plan/extend-trial, view-as start/end, audit).
5. JWT extension + `getAuthUser` exposure of `supportSession`; banner component; `/api/auth/me` returns the support claim.
6. UI: `/platform/customers` list + per-firm panel + audit log page; `SupportSessionBanner` wired into both shells.
7. Proxy: `/platform/*` matcher entry, gate `platform_owner` (and active support sessions) through.

Rollback = remove the `/platform/*` sidebar/links, ignore the model. Existing per-org behaviour is untouched.

## Open Questions

- Should view-as be read-only by default, with an explicit "enable writes" step? (Assumption: full writes from the start — necessary for actual support — with banner + per-write audit. Revisit if abuse appears.)
- Should suspend pause Razorpay billing automatically? (Assumption: **no this phase** — the operator does it in the Razorpay dashboard. The audit row prompts them.)
- Multi-platform-owner: do we need a hierarchy (owner / staff support)? (Assumption: **no this phase** — single `platform_owner` role.)
- Should the operator console have a "create customer firm" flow? (Assumption: **no** — firms self-signup via the existing public signup; the operator only manages existing ones.)
