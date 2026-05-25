## Context

Phase 1 established: `Organization` + `organizationId` on tenant models, the `forOrg(organizationId)` Prisma extension as the single staff-side scoping choke point, JWT-in-cookie staff auth (`getAuthUser()` reads `token`, backfills org for legacy tokens), SES (`src/lib/email.js`), S3 (`src/lib/s3.js`), Pusher (`src/lib/pusher.js`, never-throws pattern), and key-gated cron routes (`src/app/api/cron/*`, `?key=JWT_SECRET`). The marketing site lives in `(marketing)` with a nav that already links `/contact` and `/solutions`.

Phase 2 adds inbound lead capture, trial activation, and a client-facing portal. The portal introduces a **second class of authenticated user** (the firm's clients) that must never reach staff surfaces or other clients' data.

## Goals / Non-Goals

**Goals:**
- Capture demo leads with WhatsApp OTP; integrations degrade gracefully when unconfigured.
- Raise trial activation via an in-app checklist and an idempotent SES drip.
- A client portal where a firm's client sees only their own data within only their firm, on a separate auth lane that cannot touch staff scoping.

**Non-Goals:**
- PWA, Tally import, SEO geo-pages, portal payments (later).
- Any change to staff `forOrg` semantics.

## Decisions

### 1. Portal auth is a fully separate lane (different cookie, different secret, different resolver)
Staff use the `token` cookie via `getAuthUser()`. Portal users use a **distinct `portal_token` cookie** minted with a portal-audience claim (`aud: 'portal'`) and resolved by a new `src/lib/portalAuth.js#getPortalUser()` that returns `{ portalUserId, clientId, organizationId }`. `getAuthUser()` rejects portal tokens (wrong audience) and vice-versa, so a portal cookie can never authenticate a staff route and a staff cookie can never authenticate a portal route.
- **Why:** Eliminates the worst failure mode (a client escalating into staff surfaces). Two cookies + audience checks make cross-use impossible by construction, not by convention.
- **Alternative considered:** One unified user table with a `kind` flag. Rejected — it would route client auth through the same `getAuthUser`/`forOrg` paths used by 150 staff handlers, where a single missed `kind` check leaks staff data. Separation is safer.

### 2. Portal data access does NOT use `forOrg`; it uses an explicit double filter
Portal API handlers query the raw client with an explicit `where: { organizationId, clientId }` (or `clientId` for client-owned rows), via a small helper `portalScope(portalUser)` that returns `{ organizationId, clientId }`. The `forOrg` extension is staff-only and stays untouched.
- **Why:** Portal scoping is *narrower* than org scoping (one client, not the whole org). Reusing `forOrg` would only filter by org and still expose the whole firm's clients. An explicit, audited double-filter on the few read-only portal endpoints is clearer and safer.
- **Trade-off:** A handful of portal endpoints must each apply the filter. They are few (status, invoices, documents) and reviewable; a portal-isolation smoke test asserts a portal user for client A sees nothing of client B or of staff-only data.

### 3. Passwordless email OTP for clients
A `ClientPortalUser` row links an email to a `Client` (+`organizationId`), created when staff "enable portal access". Login: client enters email → `POST /api/portal/auth/request` issues a 6-digit OTP (hashed, short TTL) and emails it via SES → `POST /api/portal/auth/verify` checks it and sets `portal_token`. Invites reuse the same OTP/magic-link email.
- **Why:** Firms invite clients; clients shouldn't manage passwords. Mirrors the verification-token pattern already used for staff email verification.

### 4. WhatsApp + sales notifications are best-effort, never-throws (Pusher pattern)
`src/lib/whatsapp.js` exposes `sendWhatsAppOtp()` / `sendWhatsAppMessage()` behind a provider switch (`WHATSAPP_PROVIDER`). When unconfigured it logs and returns a soft failure WITHOUT throwing, and the OTP is still persisted so the flow can be completed via a fallback (in dev, the OTP is returned in the API response / logged; in prod, sales follow up manually). Demo-request creation never fails because messaging failed.
- **Why:** Matches `src/lib/pusher.js`. A provider outage or missing key must not 500 the public contact form.

### 5. Drip emails are cron-driven and idempotent via a `SentEmail` log
`api/cron/trial-emails` (GET, `?key=JWT_SECRET`, `maxDuration: 60`) runs daily: for each non-internal org with a trialing subscription, compute trial-day and send the matching template if no `SentEmail{organizationId, template}` row exists, then record one. Day-0 welcome is sent inline at onboarding (also logged) so the cron never double-sends.
- **Why:** Reuses the established cron + idempotency-log patterns; safe to re-run.

### 6. Onboarding checklist is derived state, not a workflow engine
The checklist reads live counts (`client`, `gstActivity`/filings, `invoice`) for the org plus a dismissible `onboardingChecklistDismissedAt` on `Organization`. No new step-tracking tables.
- **Why:** Cheapest correct implementation; can't drift from reality.

### 7. `DemoRequest` and `SentEmail` placement
`DemoRequest` is GLOBAL (no `organizationId` — leads predate any org) and added to `GLOBAL_MODELS` in `tenantModels.js`. `SentEmail` is tenant-scoped (`organizationId`). `ClientPortalUser` and `ClientDocument` are tenant-scoped (carry `organizationId` + `clientId`).

## Risks / Trade-offs

- **Client escalates to staff data** → separate cookie + audience-claim checks in both resolvers; portal handlers never import `getAuthUser`/`forOrg`; portal-isolation smoke test in CI-style script.
- **Portal user A sees client B's data** → every portal query filters by both `organizationId` AND `clientId` from the verified token (never from the request body); test asserts cross-client denial.
- **Adding `DemoRequest` to the wrong scoping bucket** → it's explicitly GLOBAL; if it were treated as tenant-scoped, `forOrg` would demand an org it doesn't have. Documented in `tenantModels.js`.
- **WhatsApp/SES outage blocks signups or contact form** → never-throws helpers; OTP persisted regardless; demo request saved before messaging.
- **Cron double-sends** → `SentEmail` unique on `(organizationId, template)`; day-0 logged inline.
- **proxy.js regressions** → `/portal/*` handled before staff role checks; `/contact`,`/solutions` added to the public allow-list; existing `/admin|/bdm|/leader|/member|/app` logic untouched.

## Migration Plan

1. Add new models nullable/additive; `prisma db push` + generate (dev) — no backfill needed (all new tables start empty; `DemoRequest`/`SentEmail`/portal tables have no legacy rows).
2. Ship libs (`whatsapp.js`, `portalAuth.js`) + email templates.
3. Ship demo capture + `/contact` + `/solutions` (lowest risk, fully public).
4. Ship trial checklist + drip cron.
5. Ship portal last (auth lane, invites, pages) behind the new proxy gate.

Rollback is additive: features are independent; disabling a route or unsetting env neutralizes each without touching Phase 1.

## Open Questions

- Reuse `JWT_SECRET` for portal tokens (with `aud: 'portal'`) or require a separate `PORTAL_JWT_SECRET`? (Assumption: separate secret if provided, else fall back to `JWT_SECRET` + audience claim.)
- Should portal document uploads count against the org's plan storage/limits? (Assumption: not metered in Phase 2.)
- WhatsApp provider to target first for the concrete adapter? (Assumption: implement a generic HTTP adapter shaped for AiSensy/Gupshup; exact payload finalized when keys exist.)
