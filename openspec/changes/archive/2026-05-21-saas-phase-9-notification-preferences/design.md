## Context

Today, alerts fan out from each call site directly. The audit found 30+ send sites across SES (`src/lib/email.js` exports 16 helpers), WhatsApp (`src/lib/whatsapp.js` + `src/lib/clientComms.js`), in-app Pusher bell (`src/lib/notifications.js` → `Notification` table), and the portal feed (`src/lib/portalNotify.js` → `PortalNotification`). 13 routes hand-pair an in-app `createNotification(...)` with an awaited `sendXEmail(...)` (e.g. `src/app/api/tasks/route.js:222 & :243`, `src/app/api/tasks/[id]/status/route.js:113 & :122`, `src/app/api/auth/profile/route.js:128 & :135`). The only per-recipient preference is `ClientCommsConsent.whatsappOptedOut` (`schema.prisma:1862-1873`); org-level toggles live in `WhatsAppSetting` (`schema.prisma:1826-1836`). No settings page exists for either staff or clients. `Notification.type` is a free-form string with ~25 observed values; there is no shared catalog. RBAC has `settings.view`/`settings.edit` for admins; per-user self-edit is precedented by `/api/auth/profile`.

## Goals / Non-Goals

**Goals:** every preferable alert routes through one helper that respects per-recipient channel preferences with an org-default fallback; staff and client portal users get self-service settings pages; admins get an org-defaults page with channel-test buttons; the 13 hand-paired call sites migrate to a single `notify(EVENT_KEY, …)` call without changing wire shapes.

**Non-Goals:** redesigning the bell or any individual email template; rewriting `email.js`/`whatsapp.js`/`pusher.js`; adding new alert events; cross-device/cross-browser sync of bell read state; digest/scheduled batching (parked for v2); push notifications beyond the existing Pusher channel.

## Decisions

### 1. One preference table for both staff and clients
`NotificationPreference` is keyed by `(organizationId, scope: 'user'|'client', recipientId, eventType)`. `recipientId IS NULL` rows are the **org default** for that scope+event. A `(scope='user', recipientId=user.id, eventType=…)` row is the **per-user override**. Resolution order: per-recipient row → org-default row → catalog default → off. One model, one resolver, two audiences.
- **Why:** staff and clients have different events but the same "pick channels" UX. A single table avoids divergent code paths for the two audiences and lets `notify()` route by `scope`.
- **Alternative considered:** two parallel tables (`UserNotificationPreference` + `ClientNotificationPreference`). Rejected — the resolver and settings UI would be duplicated for no benefit.

### 2. One event catalog drives the UI, the dispatcher, and the email-template mapping
`src/lib/notificationEvents.js` exports:
```
EVENTS = {
  TASK_ASSIGNED: {
    label: 'Task assigned to me',
    module: 'Tasks',
    audience: 'staff',
    defaultChannels: { inApp: true, email: true, whatsapp: false },
    sendEmail: ({ recipient, context }) => sendTaskAssignedEmail({ leaderEmail: recipient.email, leaderName: recipient.name, task: context.task }),
    buildInApp: ({ context }) => ({ type: 'TASK_ASSIGNED', title: '…', message: '…', link: tasksLink(…) }),
  },
  STATUS_CHANGED: { … },
  // … one entry per preferable event
}
```
Settings UIs iterate `EVENTS` for the matrix; `notify()` looks up the entry by `event` key; the `Notification.type` stored value matches the catalog key (legacy free-form strings stay valid; UI labels come from the catalog when matched).
- **Why:** one source of truth for what an event is called, who it goes to, and which template renders it. Adding an event = one catalog entry + one `notify()` call.

### 3. `notify({ scope, recipientId, organizationId, event, context })` is never-throws and channel-aware
The dispatcher:
1. Loads the resolved preference (per-recipient → org-default → catalog default).
2. AND-s with org-level toggles where applicable (`WhatsAppSetting.remindersEnabled`, etc. — same checks the cron does today).
3. For `inApp:true`, writes via the existing `createNotification(…)`.
4. For `email:true`, calls the catalog's `sendEmail` (which wraps the existing `src/lib/email.js` helper unchanged).
5. For `whatsapp:true`, calls the catalog's `sendWhatsApp` — for clients this routes through `sendClientWhatsApp` (preserving Phase 4's consent + audit + email-fallback contract).
6. Wraps each fan-out in try/catch so one channel's failure can't block the others or the caller.
- **Why:** matches the never-throws posture of `triggerPusher` / `notifyPortal` / `sendClientWhatsApp`. Keeps existing wire shapes — `notify()` is a router, not a rewrite.

### 4. Transactional sends bypass the preference layer — explicitly listed
Auth/verification, portal OTP, portal invite, trial drip (welcome / GSTIN / team / status / ending), demo-lead sales alert, and signup verification stay on direct calls to `email.js`/`whatsapp.js`. These are **not preferable** — withholding them breaks onboarding or auth. The dispatcher documents the carve-out so it's obvious why those routes don't migrate.
- **Why:** preference UI for "would you like to receive your login OTP?" is nonsense. Explicit carve-out > silent inconsistency.

### 5. Two-tier RBAC: admins set org defaults, every user edits their own row
Admin org-defaults endpoint gates on `settings.edit` (existing). Self-service endpoint gates on `userId === user.id` (same pattern as `/api/auth/profile`). Client portal endpoint gates on `portalUser.clientId === preference.recipientId` (same as the existing `/api/portal/consent`). No new permission keys needed.
- **Why:** matches existing precedents. A new `notifications.manage_org` key would just duplicate `settings.edit`.

### 6. Migration order minimises blast radius
- Ship the new model, catalog, and `notify()` first (no behaviour change — nothing calls it yet).
- Ship the settings UIs (read-only fallback to catalog defaults until data exists).
- Migrate the 5 simplest hand-paired routes (tasks, status, profile, document share, document request). Verify in dev.
- Migrate the 8 remaining routes (billing/invoice create/sent, payments x2, file upload, leave x2, wfh x4, reports x3, attendance x3, chat — pick the safe ones; chat group fan-out stays on direct `createNotification` since it's already per-user). Verify isolation tests stay green after each batch.

### 7. Legacy `ClientCommsConsent.whatsappOptedOut` is preserved + reflected
Read-time: `whatsappOptedOut === true` overrides any per-event WhatsApp preference for that client (hard cut). Write-time: the portal settings page shows it as a master "WhatsApp off" toggle; flipping it writes the legacy column and disables per-event WhatsApp toggles in the UI.
- **Why:** the existing opt-out is a hard compliance signal; merging it into the per-event matrix would silently relax it. Display it as a master switch.

## Risks / Trade-offs

- **Resolver round-trips on every send** → batch-load the org defaults once per request via a small in-memory cache in `notify()`; per-recipient lookup is one indexed query. Negligible at typical volumes.
- **Catalog drift from `Notification.type` strings** → run a one-time grep during the migration to assert every event used by call sites has a catalog entry. The migration only flips routes once their event is in the catalog.
- **A user sets all channels off** → the matrix UI shows a soft warning ("you'll receive nothing for this event"); `notify()` honours it. We don't second-guess explicit user choice.
- **Schema migration on live Neon** → additive only (one new table); pause at the `db push` step.
- **Tenant leakage in preferences** → every preference query goes through `forOrg`; the model carries `organizationId`; isolation tests cover it.

## Migration Plan

1. Schema: add `NotificationPreference`; `db push` + `generate`; restart dev server.
2. Catalog + dispatcher: `notificationEvents.js`, `notify.js`. No call sites changed.
3. Preference API surface: self-service, org-default, portal, channel-test.
4. Settings UIs: shared `/app/settings/notifications`, admin `/admin/settings/notifications`, portal `/portal/settings`.
5. Migrate 5 simplest hand-paired routes; verify.
6. Migrate the remaining 8; verify.
7. Document the transactional-send carve-out in CLAUDE.md.
Rollback = stop importing `notify()` and revert the migrated routes to their hand-paired form; the new model + UIs sit harmless.

## Open Questions

- Quiet hours / digest mode — in scope or v2? (Assumption: **v2** — out of scope here to keep the matrix simple and the migration tight.)
- Do we expose channel-test only to admins, or to every user for their own contact? (Assumption: **admin-only** for v1 — sending a real email/WhatsApp from a self-service page risks abuse.)
- Should client preferences default-on for WhatsApp deadline reminders? (Assumption: **yes, on** — that's today's behaviour; clients opt out via the matrix or the master `whatsappOptedOut` toggle.)
