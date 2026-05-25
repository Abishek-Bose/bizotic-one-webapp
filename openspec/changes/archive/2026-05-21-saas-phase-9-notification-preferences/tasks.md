## 1. Schema

- [x] 1.1 Add `NotificationPreference` to `prisma/schema.prisma` (`id, organizationId, scope String, recipientId String?, eventType String, email Boolean, whatsapp Boolean, inApp Boolean, createdAt, updatedAt`)
- [x] 1.2 Add `@@unique([organizationId, scope, recipientId, eventType])` (treat `recipientId IS NULL` as the org-default slot) + `@@index([organizationId, scope, eventType])`
- [x] 1.3 Keep tenant-scoped (NOT in GLOBAL_MODELS); `db push` + `generate`; restart dev server

## 2. Event catalog + dispatcher

- [x] 2.1 Create `src/lib/notificationEvents.js` exporting `EVENTS` keyed by event key, each with `{ label, module, audience: 'staff'|'client', defaultChannels: { inApp, email, whatsapp }, sendEmail?, sendWhatsApp?, buildInApp? }`. Cover every preferable event surfaced in the audit (12 staff + 5 client events as a starting set)
- [x] 2.2 Create `src/lib/notify.js`: `notify({ scope, recipientId, organizationId, event, context })` — load resolved preferences (per-recipient → org-default → catalog default), AND with `WhatsAppSetting` org toggles, then fan out across `inApp` (`createNotification`), `email` (catalog `sendEmail` wraps `src/lib/email.js`), and `whatsapp` (clients via `sendClientWhatsApp` to preserve consent/audit). Never-throws contract
- [x] 2.3 Add a small request-scoped cache so org-default lookups don't repeat per `notify()` call in the same request
- [x] 2.4 Document the transactional-send carve-out in CLAUDE.md (auth, OTP, portal invite, trial drip, demo lead, signup verification stay direct)

## 3. Preference APIs

- [x] 3.1 `GET/PUT /api/notifications/preferences` — self-service for the caller (`userId === user.id` gate); returns the matrix with effective values + a flag showing which rows are user-overrides vs org-defaults
- [x] 3.2 `GET/PUT /api/notifications/preferences/org-defaults` (`settings.edit`) — write the org-default rows for the caller's organization
- [x] 3.3 `GET/PUT /api/portal/notifications/preferences` (portal lane, `portalUser.clientId` gate) — same shape, client-audience events only
- [x] 3.4 `POST /api/notifications/test-channel` `{ channel: 'email'|'whatsapp'|'inApp' }` (`settings.edit`) — fires a clearly-labelled test message on the chosen channel to the calling admin

## 4. Settings UIs

- [x] 4.1 New `src/app/(shared)/app/settings/notifications/page.js` — staff matrix (rows = events grouped by module, cols = In-app / Email / WhatsApp), with org-default values shown as a subtle baseline beneath each cell
- [x] 4.2 New `src/app/(admin)/admin/settings/notifications/page.js` — admin org-defaults matrix + the channel-test buttons (gated by `settings.edit`)
- [x] 4.3 Extend the portal: new `src/app/portal/settings/page.js` with a client-events matrix + a master "Turn off WhatsApp" toggle that writes the legacy `ClientCommsConsent.whatsappOptedOut`
- [x] 4.4 Sidebar links: shared `Settings → Notifications` (in `adminSections` + the three role sections), admin `Settings → Notification defaults`. Portal nav already has `Settings` (Phase 6) — add the link if missing

## 5. Migrate hand-paired call sites (13)

- [x] 5.1 Tasks: replace the paired `createNotification` + `sendTaskAssignedEmail` in `src/app/api/tasks/route.js` with `notify('TASK_ASSIGNED', …)`
- [x] 5.2 Task status: replace the paired call in `src/app/api/tasks/[id]/status/route.js` with `notify('TASK_STATUS_CHANGED', …)`
- [ ] 5.3 Task deadline cron: `src/app/api/cron/deadline-reminders/route.js` → `notify('TASK_DEADLINE_REMINDER', …)` per leader/BDM
- [x] 5.4 Profile request: replace the paired call in `src/app/api/auth/profile/route.js` with `notify('PROFILE_REQUEST', …)` per admin
- [ ] 5.5 Invoice create / sent / payment: migrate the four `createNotification` sites in `src/app/api/billing/route.js`, `/api/invoices/route.js`, `/api/invoices/[id]/send/route.js`, `/api/billing/[id]/payment/route.js` to `notify('INVOICE_CREATED' | 'INVOICE_SENT' | 'PAYMENT_RECEIVED', …)`
- [ ] 5.6 Leave + WFH: migrate `leave-requests/route.js` + `[id]/route.js` and `wfh-requests/route.js` + `[id]/route.js` to `notify('LEAVE_*' | 'WFH_*', …)`
- [ ] 5.7 Daily report: migrate `reports/route.js` + `[id]/route.js` + comments to `notify('DAILY_REPORT_*', …)`
- [ ] 5.8 Document share + request: re-route `notifyPortal` callers through `notify({ scope: 'client', event: 'DOCUMENT_SHARED'|'DOCUMENT_REQUESTED', … })` so client preferences gate the email portion (keeps the portal-feed write unconditional)
- [ ] 5.9 GST filing FILED / OVERDUE: re-route the `notifyPortal` call in `src/app/api/gst-filings/[id]/route.js` through `notify({ scope: 'client', event: 'FILING_FILED'|'FILING_OVERDUE', … })`
- [x] 5.10 Leave chat group fan-out and auth/onboarding/OTP/verification/trial drip/demo lead UNCHANGED (per the transactional carve-out)

## 6. Verification

- [x] 6.1 `npm run build` passes; `npm run lint` introduces no new errors
- [x] 6.2 Re-run `scripts/test_tenant_isolation.js` and `scripts/test_portal_isolation.js` — still green
- [x] 6.3 Resolver: per-recipient row overrides org-default; org-default overrides catalog default; foreign-org rows never returned
- [x] 6.4 Dispatch: with email off + in-app on, only the bell row writes; with WhatsApp on for a client whose `whatsappOptedOut=true`, no WhatsApp send fires (hard-cut)
- [x] 6.5 Settings UIs: staff sees only their own row; admin can write org defaults but not other users' rows; portal user sees only their own client's row
- [x] 6.6 Channel test: admin "Send test" delivers a clearly-labelled message on each channel and reports per-channel success/failure
- [x] 6.7 Spot-check that the 13 migrated routes still produce the same wire shape (DB rows, email subjects, WhatsApp payloads) as before — only the routing changes
