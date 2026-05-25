## 1. Schema

- [x] 1.1 Add `AiUsage` (tenant: organizationId, userId?, feature, inputTokens, outputTokens, model, createdAt) to `prisma/schema.prisma`
- [x] 1.2 Add `WhatsAppSetting` (tenant: organizationId @unique, remindersEnabled, paymentNudgesEnabled, broadcastsEnabled, senderNumber, createdAt/updatedAt)
- [x] 1.3 Add `WhatsAppMessage` (tenant: organizationId, clientId?, toNumber, template, body, status, direction default OUT, periodKey?, createdAt; index for idempotency)
- [x] 1.4 Add `ClientCommsConsent` (tenant: organizationId, clientId @unique-per-org, whatsappOptedOut, optedOutAt) + relation from `Client`
- [x] 1.5 Optional `AiDraft` (tenant: organizationId, entityType, entityId?, feature, content, acceptedAt?) for saved drafts
- [x] 1.6 Keep all new models tenant-scoped (they all carry organizationId); `db push` + `generate`; restart

## 2. AI library

- [x] 2.1 Add `@anthropic-ai/sdk` dependency (fallback: Anthropic REST via `fetch` if install unavailable)
- [x] 2.2 Create `src/lib/ai.js`: `isAiConfigured()`, `runAi({ feature, system, messages, model })` — Anthropic call with `cache_control` on the static system prompt, default `AI_MODEL` (`claude-sonnet-4-6`), never-throws soft-fail, returns `{ ok, text, usage }`
- [x] 2.3 Create `src/lib/aiPrompts.js`: system prompts for notice-summary, anomaly-explain, cma-draft (India GST context; advisory framing; required output shape)
- [x] 2.4 Add env placeholders `ANTHROPIC_API_KEY`, `AI_MODEL` to `.env` and CLAUDE.md
- [x] 2.5 Add `aiEnabled` flag to plan limits in `src/lib/plans.js` + `assertAiEnabled(organizationId)`; record usage via `AiUsage`

## 3. AI endpoints + UI

- [x] 3.1 `POST /api/ai/notice-summary` — `forOrg` load the notice, run AI, log usage, return summary + draft reply (advisory)
- [x] 3.2 `POST /api/ai/anomalies` — deterministic rule checks over the org's filings (GSTR-1 vs 3B, missing periods, overdue), then AI narration; return flagged items
- [x] 3.3 `POST /api/ai/cma-draft` — accept financial inputs, return an editable CMA-style draft (Opus optional)
- [x] 3.4 AI summary/reply card on the GST notice view (button → result → edit → optional save to `AiDraft`)
- [x] 3.5 Anomalies card on the GST overview/filings page; "AI-generated, verify" labelling throughout
- [x] 3.6 Plan-gated + graceful "AI not configured" empty states

## 4. WhatsApp settings, consent & audit

- [x] 4.1 `GET/PUT /api/whatsapp/settings` (admin) — per-org automation toggles + sender
- [x] 4.2 `GET/POST /api/whatsapp/templates` — manage reusable message templates (org-scoped)
- [x] 4.3 Client opt-out: `POST /api/portal/consent` (portal lane) and a staff toggle writing `ClientCommsConsent`
- [x] 4.4 Central `sendClientWhatsApp({ org, client, template, body, periodKey })` helper: consent check → existing `whatsapp.js` send → write `WhatsAppMessage` audit row; SES email fallback for opted-out/unreachable
- [x] 4.5 WhatsApp settings + audit-log page (staff)

## 5. Reminders cron + broadcasts

- [x] 5.1 `GET /api/cron/whatsapp-reminders?key=...`: for each org with reminders enabled, compute due GST deadlines + overdue invoices, send via the central helper once per `(clientId, template, periodKey)` (audit-log idempotency)
- [x] 5.2 `POST /api/whatsapp/broadcast`: bounded, opt-out-filtered, rate-aware sequential send to a selected client segment; each send logged
- [x] 5.3 Broadcast UI: pick segment, preview, send, show results
- [x] 5.4 `vercel.json`: ensure `api/cron/whatsapp-reminders` (cron glob already 60s) and bump AI routes (`api/ai/**`) maxDuration

## 6. Verification

- [x] 6.1 `npm run build` passes; `npm run lint` no new errors
- [x] 6.2 Re-run `scripts/test_tenant_isolation.js` and `scripts/test_portal_isolation.js` — still green
- [x] 6.3 AI: with no `ANTHROPIC_API_KEY`, features show unavailable and nothing throws; with a key, notice-summary returns a draft and logs `AiUsage`
- [x] 6.4 WhatsApp: reminders cron sends once per period and is idempotent on re-run; opted-out client skipped; broadcast excludes opt-outs; all org-scoped
- [x] 6.5 Confirm no AI output is ever written to a compliance record without explicit user acceptance
