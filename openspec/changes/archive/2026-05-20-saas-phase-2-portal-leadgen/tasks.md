## 1. Schema

- [x] 1.1 Add `DemoRequest` (GLOBAL: id, name, phone, firmSize, product, otpHash, otpExpiresAt, verified, verifiedAt, createdAt) to `prisma/schema.prisma`
- [x] 1.2 Add `SentEmail` (tenant: organizationId, template, sentAt; `@@unique([organizationId, template])`) and `onboardingChecklistDismissedAt` on `Organization`
- [x] 1.3 Add `ClientPortalUser` (tenant: organizationId, clientId, email, otpHash, otpExpiresAt, lastLoginAt, isActive; `@@unique([organizationId, email])`) and relation from `Client`
- [x] 1.4 Add `ClientDocument` (tenant: organizationId, clientId, fileUrl, fileKey, fileName, fileSize, uploadedByPortal Boolean, createdAt)
- [x] 1.5 Add `DemoRequest` to `GLOBAL_MODELS` in `src/lib/tenantModels.js`; keep the other three as tenant models
- [x] 1.6 `npx prisma db push` + `generate`; restart dev server

## 2. WhatsApp + email helpers

- [x] 2.1 Create `src/lib/whatsapp.js`: `isWhatsAppConfigured()`, `sendWhatsAppOtp(phone, code)`, `sendWhatsAppMessage(phone, text)` — provider switch via `WHATSAPP_PROVIDER`, generic HTTP adapter, never throws (Pusher pattern), soft-fail + log when unconfigured
- [x] 2.2 Add env placeholders to `.env` and CLAUDE.md: `WHATSAPP_PROVIDER`, `WHATSAPP_API_KEY`, `WHATSAPP_SOURCE_NUMBER`, `SALES_NOTIFY_EMAIL`, `SALES_WHATSAPP_NUMBER`, `PORTAL_JWT_SECRET`
- [x] 2.3 Add SES templates to `src/lib/email.js`: `sendDemoSalesAlert`, `sendTrialWelcome`, `sendTrialGstinNudge`, `sendTrialTeamNudge`, `sendTrialStatus`, `sendTrialEndingSoon`, `sendPortalInvite`, `sendPortalOtp`

## 3. Demo lead capture

- [x] 3.1 `POST /api/demo-request`: validate, create `DemoRequest`, issue OTP (hashed), call `sendWhatsAppOtp` (best-effort). In dev, return/log the code for testing.
- [x] 3.2 `POST /api/demo-request/verify`: check OTP, mark verified, fire `sendWhatsAppMessage`(sales) + `sendDemoSalesAlert` (SES)
- [x] 3.3 `(marketing)/contact/page.js`: "Book a demo" modal (name, phone +91, firm size, product) → request → OTP step → success
- [x] 3.4 `(marketing)/solutions/page.js`: basic solutions page (matches the marketing nav link + design system in `@/components/marketing/ui`)
- [x] 3.5 Admin triage page `(admin)/admin/demo-requests` + `GET /api/demo-request` (admin-only) listing/filtering leads
- [x] 3.6 `src/proxy.js`: ensure `/contact` and `/solutions` are public (outside the matcher / allow-listed)

## 4. Trial activation

- [x] 4.1 `GET /api/onboarding/checklist`: returns step completion derived from live counts (`client`, GST filings/activity, `invoice`) + dismissed flag for the caller's org
- [x] 4.2 `OnboardingChecklist` component in `DashboardShell` (shows until complete/dismissed); `POST /api/onboarding/checklist/dismiss`
- [x] 4.3 Send day-0 welcome inline at onboarding completion (`POST /api/onboarding`) and record a `SentEmail`
- [x] 4.4 `GET /api/cron/trial-emails?key=...`: select trialing non-internal orgs, compute trial-day, send the due template once via `SentEmail` idempotency
- [x] 4.5 `vercel.json`: bump `api/cron/trial-emails` to `maxDuration: 60`

## 5. Client portal — auth lane

- [x] 5.1 Create `src/lib/portalAuth.js`: `signPortalToken({portalUserId, clientId, organizationId})` with `aud:'portal'`, `getPortalUser()` reading the `portal_token` cookie; reject non-portal audience
- [x] 5.2 Harden `src/lib/jwt.js`/`getAuthUser()` so staff verification rejects tokens with `aud:'portal'` (and portal verify rejects staff tokens)
- [x] 5.3 `POST /api/portal/auth/request` (email → OTP via `sendPortalOtp`) and `POST /api/portal/auth/verify` (OTP → set `portal_token`); `POST /api/portal/auth/logout`
- [x] 5.4 `src/proxy.js`: gate `/portal/*` (except `/portal/login`) on a valid `portal_token`; redirect to `/portal/login` otherwise; add to matcher
- [x] 5.5 Staff side: `POST /api/clients/[id]/portal` to enable access + create `ClientPortalUser` + send `sendPortalInvite`; small UI control on the client page

## 6. Client portal — pages & data (scoped by org + client from token)

- [x] 6.1 Helper `portalScope(portalUser)` → `{ organizationId, clientId }`; ALL portal data handlers filter by both, from the token (never request input)
- [x] 6.2 `/portal/login` page (email → OTP) and `/portal` layout (separate shell, no staff DashboardShell)
- [x] 6.3 `/portal` status page + `GET /api/portal/status`: this client's GST filings + tasks, read-only
- [x] 6.4 `/portal/invoices` + `GET /api/portal/invoices` (list) and PDF download reusing the invoice PDF route, authorized for the owning client
- [x] 6.5 `/portal/documents` + `GET/POST /api/portal/documents` (list + upload to S3 via `src/lib/s3.js`) and download; staff can also see `ClientDocument`s on the client page

## 7. Verification

- [x] 7.1 Portal-isolation smoke test `scripts/test_portal_isolation.js`: portal user for client A cannot read client B's data nor any staff-only data; staff token rejected by portal routes and vice-versa
- [ ] 7.2 Manual: demo request → OTP verify → sales alert (with provider unconfigured, confirm graceful fallback) — **USER: needs WhatsApp keys for live send**
- [x] 7.3 Manual: trial drip cron sends each template once; re-run sends nothing
- [x] 7.4 Manual: enable portal for a client → invite → client OTP login → sees only their status/invoices/documents
- [x] 7.5 `npm run build` passes; `npm run lint` no new errors
