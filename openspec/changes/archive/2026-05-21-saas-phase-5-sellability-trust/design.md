## Context

Phases 1–4 delivered multi-tenancy (`src/lib/tenantPrisma.js`, `forOrg`), Razorpay subscription billing (`src/lib/plans.js`, `src/lib/razorpay.js`, `/api/billing/*`, `WebhookEvent` idempotency), a 14-day trial with onboarding, a marketing site, and the AI/WhatsApp lanes. The schema already carries `SubscriptionStatus` (incl. `TRIALING`) and `Organization.trialEndsAt`. The e-invoice payload builder exists (`src/lib/einvoice.js`) but defaults to a stub provider that returns a fake IRN. Plan-limit enforcement throws `PlanLimitError` (HTTP 402 with `upgrade:true`) but no UI consumes the existing `/api/billing/checkout` route. This phase hardens the trust/credibility surface so the product survives a CA's demo, without adding new accounting features.

## Goals / Non-Goals

**Goals:** remove every "demo-killer" found in the audit — fake IRN, fabricated marketing, template credit, mislabelled modules; enforce trial expiry; give a real in-app upgrade path; deepen global search to accounting entities; small UX/cleanup wins (branded confirm, legacy-billing removal, dead dependency).

**Non-Goals:** building GST 2A/2B reconciliation, real GSP e-invoicing, e-way bill, ITR/TDS computation, double-entry accounting (those are Phases 6–7). No redesign of the sidebar IA beyond truthful labelling. No new external services.

## Decisions

### 1. Remove the e-invoice action — it is out of scope for the target market
The product is sold to GST firms whose clients fall **below the mandatory e-invoice (IRN) threshold**, where a standard digital invoice is legally valid under GST rules. E-invoicing is therefore not a product feature. The E-Invoice button is removed from the billing detail page and the `/api/invoices/[id]/einvoice` path no longer returns a mock IRN that could be read as valid. `src/lib/einvoice.js` (the payload builder) may stay in the repo dormant with no UI entry point, in case a future opt-in is ever wanted, but it is not wired or advertised.
- **Why:** the audit's #1 demo-killer was a fake IRN. Since the feature isn't needed at all for this market, removing it is cleaner and more honest than gating it as "coming soon," and it drops the "real GSP e-invoice" item from the future roadmap.

### 2. Trial enforcement at the edge, mirroring the existing proxy gate
`src/proxy.js` already verifies the JWT for `/admin|/bdm|/leader|/member|/app`. Add a lightweight check: if the org's subscription status is `TRIALING`/none and `trialEndsAt` is in the past, redirect app routes to a `/billing` upgrade wall (allow `/billing`, `/api/billing/*`, logout, and account settings through). To avoid a DB read in edge middleware, carry `trialEndsAt`/`status` in the JWT at login/refresh (the token is already re-issued); `getAuthUser()` remains the server-side source of truth for API gating.
- **Why:** indefinite free access is a revenue leak and breaks SaaS metrics. Reusing the existing proxy keeps one gate, not many.
- **Alternative considered:** per-API trial checks everywhere — rejected as scattered and easy to miss.

### 3. In-app upgrade path reuses the existing checkout route
A new admin **Billing & Plan** page renders current plan/usage (from `getUsage`) + the plan matrix and calls `/api/billing/checkout`. `PlanLimitError` responses (402) already carry `upgrade:true`; the client surfaces an "Upgrade" CTA linking to `/billing`. No new billing backend.
- **Why:** the backend exists; only the UI is missing. A blocked user must be able to pay without hunting.

### 4. Truthful labelling instead of deleting thin modules
Income Tax / Audit / Balance Sheet / CA Certificate "overview" pages stay, but are clearly framed as **task trackers/shortcuts** (heading/subtext), and marketing copy is aligned to what is actually built. We do not claim reconciliation or live e-invoicing.
- **Why:** cheaper and more honest than half-building modules now; keeps the marketing/app contract intact until Phases 6–7 deepen them.

### 5. Global search extension is additive and org-scoped
`/api/search` gains invoice-number, GSTIN, and accounting-client matches, all via `forOrg`. Result types get distinct icons/sections in `GlobalSearch.js`. Bounded result counts per type.
- **Why:** "find invoice #…" / "find GSTIN …" are daily CA actions; the current scope (clients/tasks/leads/deals) misses them. Tenant scoping is mandatory.

### 6. Cleanup is low-risk and verifiable
Remove the `globals.css` template-credit comment lines; replace `window.confirm()` on task delete with the existing branded confirm/modal pattern; remove `next-auth` from `package.json` (confirmed zero imports). The automated client billing (the `Invoice` module — recurring generation, PDF, send) is a core working feature and is left fully intact; Phase 5 does not modify invoice generation. Legacy `Billing` list-view consolidation is investigate-first and only done if it is confirmed unused; rows are never deleted.
- **Why:** each is small, but together they remove IP/credibility/UX rough edges. `next-auth` removal is verified safe by a zero-import grep.

## Risks / Trade-offs

- **Trial gate locking out legitimate users** → only gate orgs whose status is trialing/none AND `trialEndsAt` is past; grandfathered ENTERPRISE/internal orgs (Phase 1) are unaffected; always allow `/billing` + logout so a user can never be fully trapped.
- **JWT carrying stale trial state** → tokens are short-lived and re-issued; `getAuthUser()` re-checks server-side for API calls, so the edge gate is a UX redirect, not the security boundary.
- **Removing the e-invoice action hides a feature someone expected** → it is intentionally out of scope for the below-threshold market; the standard invoice (PDF + share link) remains and is legally valid. `einvoice.js` stays dormant in the repo so a future opt-in is cheap.
- **Legacy `Billing` removal hiding historical data** → only remove it from the new invoicing UI surface; the model/rows remain in the DB and any dedicated legacy view (do not delete data).
- **`next-auth` removal** → guarded by a zero-import check before removing; build re-run confirms.

## Migration Plan

1. No schema migration expected (`trialEndsAt`/`SubscriptionStatus` already exist). If JWT claims are extended, it is additive and backward-compatible (legacy tokens fall back to `getAuthUser` DB lookup).
2. Ship UI/copy/cleanup changes; ship the trial gate behind the existing proxy; ship the billing page + search extension.
3. Rollback = revert the proxy gate and re-show the e-invoice button; no data affected.

## Open Questions

- Should the trial gate also block `/app/*` read-only views, or allow read-only and block writes? (Assumption: redirect all app routes to the upgrade wall except billing/account/logout — simplest and clearest.)
- Delete `einvoice.js` entirely, or leave it dormant in the repo? (Assumption: leave it dormant with no UI entry point — removal of the button is what matters; the lib is harmless and keeps a future opt-in cheap.)
- Replace fabricated testimonials with nothing, or with a generic "trusted by early CA partners" statement? (Assumption: honest "early access — be among the first" treatment, no fake names/logos.)
