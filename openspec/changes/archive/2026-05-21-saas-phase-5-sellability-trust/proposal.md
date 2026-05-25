## Why

A competitive teardown against WebLedger plus an internal codebase audit found that Bizotic One CRM's launch blocker is not missing features — it is **trust and polish**. The product currently ships fabricated marketing content, an e-invoice button that returns a fake IRN (`mock:true`) in production, "modules" that are only task-filter shortcuts, a third-party template credit left in the CSS, no trial enforcement, and no in-app way to pay/upgrade. Any informed Chartered Accountant evaluating the product will hit one of these within minutes and end the demo. These are days of cleanup, not large builds, and they unblock every sales conversation — so they come before any new accounting feature work.

Note on e-invoicing: the target market is GST firms and their clients, who fall **below the government's mandatory e-invoice (IRN) threshold**. Below that threshold a standard digital/paper invoice from regular billing software is legally valid under GST rules. E-invoicing is therefore **out of scope as a product feature** — the existing invoice (PDF + share link) is sufficient. The e-invoice action is removed (not deferred), which also drops the "real GSP e-invoice" item from the future roadmap.

## What Changes

- **Remove e-invoice**: the e-invoice action is removed from the billing UI (not needed for the below-threshold target market; the standard invoice is legally valid). The stub that returns a fake IRN no longer reachable from the product. **BREAKING** for any caller relying on the stub returning a fake IRN.
- **Trustworthy marketing**: replace fabricated testimonials and fictional trust logos with honest "early access / be the first" treatment; align feature copy so nothing claims a capability that isn't actually built (GST reconciliation, live e-invoicing).
- **Remove the third-party template attribution** ("CRMS by DreamsTechnologies") from `globals.css`.
- **Truthful module labelling**: pages that are task-filter shortcuts (Income Tax, Audit, Balance Sheet, CA Certificate) are presented as trackers/shortcuts, not as full modules, so the UI matches the marketing.
- **Trial enforcement**: access is gated once `trialEndsAt` passes for a non-subscribed org; the user sees an upgrade wall instead of indefinite free access.
- **In-app upgrade path**: a billing/plans page surfaces the existing checkout flow; plan-limit errors (`PlanLimitError`) link to it with an Upgrade CTA.
- **Deeper global search**: Ctrl+K also searches invoices (by number), GSTINs / accounting clients, so accounting workflows are findable.
- **Branded confirm dialog** replaces the dated `window.confirm()` on task delete.
- **Cleanup**: retire the legacy `Billing` model from the billing UI in favour of `Invoice`; remove the unused `next-auth` dependency.

## Capabilities

### New Capabilities
- `trial-billing-gating`: trial-expiry enforcement and the in-app upgrade/checkout path that lets a trial or limit-blocked org subscribe without leaving the app.
- `launch-trust-polish`: the demo-credibility surface — removal of the e-invoice action (out of scope for the below-threshold market), truthful marketing/module labelling, removed template credit, branded confirm dialog, and the legacy-billing/next-auth cleanup.
- `global-search-accounting`: extending global search to cover invoices, GSTINs, and accounting clients.

### Modified Capabilities
<!-- No existing openspec/specs/ capability has requirement-level changes; prior phases archived their deltas. New behavior is captured as new capabilities above. -->

## Impact

- **Marketing**: `src/app/(marketing)/page.js`, `features/`, related copy.
- **Billing/SaaS**: `src/lib/plans.js` (PlanLimitError surfacing), `src/proxy.js` (trial gate), new admin billing/plans page consuming `src/app/api/billing/checkout/route.js`; `SubscriptionStatus`/`trialEndsAt` already in schema (no migration expected).
- **Invoicing**: billing detail page (remove the E-Invoice button), `src/lib/einvoice.js` (left dormant / no UI entry point), billing list page (legacy `Billing` removal).
- **Search**: `src/components/GlobalSearch.js`, `src/app/api/search/route.js`.
- **UI**: `src/app/globals.css` (credit removal), task delete confirm modal, the four "overview" pages’ labelling, `Sidebar.js` (only if labels change).
- **Dependencies**: remove `next-auth` from `package.json`.
- **No new external services.** No destructive DB migration anticipated (additive at most).
