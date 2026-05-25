## Why

The product fires more than 30 distinct alerts across **four uncoordinated channels** (SES email, WhatsApp, in-app Pusher bell, portal feed), with **13 routes hand-pairing** in-app + email sends side-by-side (tasks, status, billing, leave/wfh, reports, profile, deadline cron, document share/request, GST filing transitions, invoice-overdue cron). The only per-recipient preference that exists today is `ClientCommsConsent.whatsappOptedOut` — there is no per-staff preference at all, no settings page anywhere, and no unified helper. Result: a staff member who wants daily-digest email and no chat-DM bell pings can't get it; a client who'd rather get GST deadlines by email instead of WhatsApp can't choose. This phase fixes that without changing any of the underlying channel libraries.

## What Changes

- **One preference store** for both staff and clients: a new `NotificationPreference` model keyed by `(scope, recipientId, eventType)` with per-channel booleans (`email`, `whatsapp`, `inApp`). Org-default rows (no recipient id) + per-recipient overrides.
- **One event catalog** (`src/lib/notificationEvents.js`) that names every user-visible alert with its module, label, audience (staff/client), default channels, and the email template to use. Drives both the settings UI and the dispatcher.
- **One dispatcher** (`src/lib/notify.js`): `notify({ scope, recipientId, organizationId, event, context })` resolves the recipient's effective preferences (org default → per-recipient override → org-level WhatsApp toggles from Phase 4) and fans out to email / WhatsApp / in-app via the existing channel libs. Never-throws, mirroring `notifyPortal`/`triggerPusher`.
- **Migrate the 13 hand-paired call sites** to a single `notify(EVENT_KEY, …)` call. Auth / onboarding / OTP / demo lead / trial drip / portal invite stay as **transactional** sends that bypass the preference layer (these aren't preferable).
- **Self-service settings UI**: a shared `/app/settings/notifications` page (matrix of events × channels, with the org default shown as the baseline). Any authenticated user edits their own row.
- **Admin org-defaults UI**: `/admin/settings/notifications` (gated by `settings.edit`) writes the org-default row + a "send a test" button per channel so admins can validate SES / WhatsApp / Pusher config without firing real alerts.
- **Client portal preferences**: extend the existing portal consent page so clients pick email vs WhatsApp per event (deadline reminder, payment nudge, document shared/requested, filing FILED/OVERDUE). The legacy `ClientCommsConsent.whatsappOptedOut` is folded in as a derived "WhatsApp off across the board" toggle.

## Capabilities

### New Capabilities
- `notification-preferences`: per-recipient channel preferences (staff + client) with an org-default fallback; self-service settings UIs for staff and client portal; admin org-defaults page with channel-test buttons.
- `unified-notification-dispatch`: a single `notify()` helper + event catalog that routes every preferable alert through the preference store and the existing channel libs, replacing 13 hand-paired call sites.

### Modified Capabilities
<!-- No requirement-level change to existing openspec/specs/ capabilities; this is additive net-new behaviour that wraps the existing channel libraries. -->

## Impact

- **Schema** (`prisma/schema.prisma`): new `NotificationPreference` model (`id, organizationId, scope, recipientId?, eventType, email, whatsapp, inApp, createdAt, updatedAt`, unique on `(organizationId, scope, recipientId, eventType)`). Additive `db push` + `generate`, no destructive migration. Optional one-time seed of defaults from the event catalog on first call per org.
- **New libs**: `src/lib/notificationEvents.js` (catalog), `src/lib/notify.js` (dispatcher). No changes to `email.js`, `whatsapp.js`, `clientComms.js`, `pusher.js`, `portalNotify.js` — `notify()` calls into them.
- **APIs**: new `GET/PUT /api/notifications/preferences` (self-service for the caller), `GET/PUT /api/notifications/preferences/org-defaults` (admin), `GET/PUT /api/portal/notifications/preferences` (client portal), `POST /api/notifications/test-channel` (admin test send).
- **UI**: 3 new settings pages (`/app/settings/notifications`, `/admin/settings/notifications`, `/portal/settings`); 2 sidebar links (shared `Settings → Notifications`, admin `Settings → Notification defaults`); 1 portal nav link (`Settings`).
- **Migration of 13 routes** to `notify(EVENT_KEY, …)` — none of the wire shapes (DB rows, email subjects, WhatsApp payloads) change; the only difference is preference-aware routing.
- **No new external services.** No destructive migration. Tenant scoping via `forOrg` on every preference query.
