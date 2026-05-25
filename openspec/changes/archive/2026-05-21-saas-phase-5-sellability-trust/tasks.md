## 1. Remove e-invoice (out of scope for the below-threshold market)

- [x] 1.1 Remove the E-Invoice button/action from the billing detail page (`src/app/(admin)/admin/billing/[id]/page.js`); standard invoice (PDF + share link) remains
- [x] 1.2 Ensure the `/api/invoices/[id]/einvoice` path no longer returns a mock IRN that could be read as valid (remove the route or make it return a clear "not supported")
- [x] 1.3 Leave `src/lib/einvoice.js` dormant (no UI entry point); remove any e-invoice references from marketing/feature copy

## 2. Truthful marketing & module labelling

- [x] 2.1 Remove fabricated testimonials + fictional trust logos from `src/app/(marketing)/page.js`; replace with honest "early access / be the first" treatment
- [x] 2.2 Align marketing copy (home + `features/`) so GST reconciliation and live e-invoicing are not claimed as available
- [x] 2.3 Reframe the Income Tax / Audit / Balance Sheet / CA Certificate overview pages as task trackers/shortcuts (heading + subtext), not full modules
- [x] 2.4 Remove the "CRMS by DreamsTechnologies" template-credit comment from `src/app/globals.css` (both occurrences)

## 3. Trial enforcement + in-app upgrade

- [x] 3.1 Carry `subscriptionStatus` + `trialEndsAt` in the JWT at login/refresh (additive; legacy tokens fall back to `getAuthUser` DB lookup)
- [x] 3.2 In `src/proxy.js`, redirect app routes to `/billing` when the org is trialing/none AND `trialEndsAt` is past; always allow `/billing`, `/api/billing/*`, account settings, and logout; never gate grandfathered/active orgs
- [x] 3.3 Create an admin **Billing & Plan** page that shows current plan/usage (`getUsage`) + the plan matrix and starts checkout via `/api/billing/checkout`
- [x] 3.4 Surface an "Upgrade" CTA wherever a `PlanLimitError` (402, `upgrade:true`) is shown, linking to `/billing`
- [x] 3.5 Add a `/billing` route reachable for the expired-trial upgrade wall

## 4. Global search — accounting entities

- [x] 4.1 Extend `src/app/api/search/route.js` (via `forOrg`) to match invoices by number and clients/accounting clients by GSTIN, with bounded per-type result counts
- [x] 4.2 Render the new result types with distinct icons/sections in `src/components/GlobalSearch.js`

## 5. UX & cleanup

- [x] 5.1 Replace `window.confirm()` task delete (`src/app/(admin)/admin/tasks/page.js`) with the branded confirm/modal pattern
- [x] 5.2 Investigate the legacy `Billing` vs new `Invoice` paths FIRST. The automated client billing (recurring generation, PDF, send) is the `Invoice` module and must stay fully intact. Only consolidate the list view if legacy `Billing` is confirmed unused/empty for the org; otherwise leave both visible. Never delete legacy billing rows.
- [x] 5.3 Remove the unused `next-auth` dependency from `package.json` (verify zero imports first)

## 6. Verification

- [x] 6.1 `npm run build` passes; `npm run lint` introduces no new errors
- [x] 6.2 Re-run `scripts/test_tenant_isolation.js` and `scripts/test_portal_isolation.js` — still green
- [x] 6.3 The billing UI presents no e-invoice/IRN action; the standard invoice (PDF + share link) still works; the legacy e-invoice path returns no valid-looking IRN
- [x] 6.4 An org past `trialEndsAt` with no active subscription is redirected to `/billing`; an active/grandfathered org is not; billing + logout always reachable
- [x] 6.5 Global search returns an invoice by number and a party by GSTIN, org-scoped; no fabricated testimonials/logos remain; no template credit remains in `globals.css`
