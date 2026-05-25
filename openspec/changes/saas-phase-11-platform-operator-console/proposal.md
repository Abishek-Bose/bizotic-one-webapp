## Why

The app is multi-tenant (every query goes through `forOrg`, isolation tests prove it), but it has no **platform-operator console**. The moment a paying customer firm calls and asks to extend their trial, change their plan, or get help with an issue, you (Bizotic) have no in-app way to do it — you'd have to SQL into Neon, hit the Razorpay dashboard, or log in as the grandfathered internal admin (which by design only sees its own org's data). That doesn't scale past a handful of customers. This phase adds the cross-org operator console: a list of every customer firm with plan/status/trial counters, the four operational actions (suspend / resume, change plan, extend trial), a clearly-banner-pinned "View as" support impersonation flow, and an audit log of every cross-tenant action.

## What Changes

- **New `platform_owner` role** — distinct from the per-org `admin` role; logs in through the same `/login`, lands on `/platform`. Belongs to Bizotic's own grandfathered internal organization.
- **Operator console** at `/platform/customers`: list of every customer firm with their plan, subscription status, trial-ends date, and user count, plus a 3-counter strip (active / trialing / past-due). Search + pagination.
- **Operator actions** per firm: **Suspend / Resume** (writes `Subscription.status`), **Change plan** (writes `Subscription.planId`), **Extend trial** (writes `Subscription.trialEndsAt`). All audit-logged.
- **View as** support session: the operator picks a target user in a target org; the system issues a short-lived JWT for that user with a `supportSession` claim; a fixed banner ("Support session — viewing as X · End session") is pinned across every page (`DashboardShell` + `PortalNav`) for the duration. Every write made during the session is audit-logged with the operator's id. The operator can end the session anytime; it also expires automatically.
- **Operator audit log** (`OperatorAuditLog`): one row per cross-tenant operator action, visible from the console.
- **A small seed script** (`scripts/seed_platform_owner.js`) to bootstrap the first platform-owner user against the internal org. Idempotent.

## Capabilities

### New Capabilities
- `platform-operator-console`: cross-tenant view of all customer firms, the four operational actions (suspend / resume / change-plan / extend-trial), the aggregate counters, and the operator audit log. All gated by the new `platform.view` / `platform.act` permissions.
- `platform-view-as`: support impersonation — issuing and ending a time-bounded "view as" session for a specific user in a target org, with a fixed banner on every page during the session and every action recorded in the operator audit log.

### Modified Capabilities
<!-- No requirement-level change to existing openspec/specs/ capabilities; this is additive net-new behaviour that DELIBERATELY bypasses forOrg on its own endpoints only. -->

## Impact

- **Schema** (`prisma/schema.prisma`): one new `OperatorAuditLog` model (`id, operatorId, action, targetOrgId, targetUserId?, payload Json, createdAt`). Additive `db push` + `generate`, no destructive migration.
- **New role**: `platform_owner` added to `SYSTEM_ROLES` in `src/lib/permissions.js`, plus three new permission keys (`platform.view`, `platform.act`, `platform.view_as`) with `adminOnly: true` so even sub-admin can't see them.
- **JWT claim extension**: the existing JWT gains an optional `supportSession: { operatorId, originalUserId, originalRole, expiresAt }` claim. Legacy tokens unaffected. The proxy + `getAuthUser` look the same; only `/api/auth/me` exposes the support-session info to the UI for the banner.
- **APIs** (under a new `src/app/api/platform/` namespace, all gate on `platform.view` or `platform.act` and explicitly DO NOT use `forOrg` — they use raw `prisma` with explicit org targeting):
  - `GET /api/platform/stats` — aggregate counters.
  - `GET /api/platform/organizations` — list with filters/pagination.
  - `POST /api/platform/organizations/[id]/suspend` / `/resume`.
  - `POST /api/platform/organizations/[id]/change-plan` `{ planCode, cycle }`.
  - `POST /api/platform/organizations/[id]/extend-trial` `{ days }`.
  - `POST /api/platform/view-as` `{ organizationId, userId }` — issues the support-session token (signs a new JWT with the support claim; cookie swapped).
  - `POST /api/platform/view-as/end` — restores the operator's own session.
  - `GET /api/platform/audit` — paginated audit log.
- **UI**: new `/platform/customers` list page, `/platform/audit` log page, `/platform/[organizationId]` detail panel with the action buttons. A `SupportSessionBanner` component rendered by both `DashboardShell` and `PortalNav` when the JWT carries a `supportSession` claim.
- **Proxy**: existing `/platform/*` matcher entry added; the proxy permits `platform_owner` (and any active support session) past the role gate.
- **No new external services.** No destructive migration. Tenant isolation tests must stay green — they only cover the per-org code paths, which are unchanged.
