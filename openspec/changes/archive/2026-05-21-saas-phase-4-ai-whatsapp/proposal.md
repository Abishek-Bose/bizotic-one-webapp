## Why

Phases 1–3 made Bizotic One a complete, sellable SaaS. Phase 4 adds two differentiators competitors only *advertise*: **AI assistance** for the high-effort GST work (notice triage, reply drafting, anomaly spotting, CMA-style drafts) and **outbound WhatsApp automation** (deadline reminders, payment nudges, broadcast alerts) — the exact ₹10,000 add-on WebLedger upsells. Both reuse existing primitives: the GST data + `forOrg` scoping, and the Phase-2 `src/lib/whatsapp.js` helper.

## What Changes

- **AI assist** — a new `src/lib/ai.js` (Anthropic API, prompt caching, never-throws + graceful "AI not configured" fallback) powering: (1) **GST notice summarizer + reply drafter** on a `GstNoticeEntry`, (2) **filing/ledger anomaly flags** (e.g. GSTR-1 vs 3B mismatch hints, missing-period detection) surfaced as advisory cards, (3) a **draft CMA-style report** from a client's financial inputs. AI calls are metered per org via an `AiUsage` log (token counts), gated by a plan flag, and outputs are advisory/editable — never auto-filed. Default model Sonnet (cost/latency); Opus optional for the CMA draft.
- **WhatsApp automation** — outbound, opt-in messaging built on the existing helper: (1) **automated GST-deadline reminders** to clients (cron-driven), (2) **invoice/payment nudges**, (3) **broadcast campaigns** to a selected client list ("Bizotic GST Alerts"). Per-org settings (which automations are on), reusable templates, a `WhatsAppMessage` send/audit log with idempotency, and client **opt-out/consent** handling. Sends are best-effort and rate-aware.

## Capabilities

### New Capabilities
- `ai-assist`: Anthropic-backed GST notice summarize/reply, anomaly flags, CMA-style draft; per-org usage metering + plan gate; advisory, editable outputs.
- `whatsapp-automation`: opt-in outbound reminders (deadlines, invoices/payments), broadcast campaigns, per-org settings/templates, consent + send audit log.

### Modified Capabilities
- (none — additive. `plan-enforcement` gains two optional feature flags but its existing requirements are unchanged.)

## Impact

- **New libs**: `src/lib/ai.js` (Anthropic client + prompt caching + `isAiConfigured()`), `src/lib/aiPrompts.js` (system prompts/templates), reuse `src/lib/whatsapp.js`.
- **Schema**: `AiUsage` (tenant: org, feature, inputTokens, outputTokens, createdAt), `WhatsAppMessage` (tenant: org, clientId?, to, template, status, direction, createdAt; idempotency key), `WhatsAppSetting` (tenant: per-org automation toggles + sender), `ClientCommsConsent` (tenant: clientId, whatsappOptedOut). Optional advisory fields are stored in `AiUsage`/a generic `AiDraft`, not written onto compliance tables.
- **Routes**: `api/ai/notice-summary`, `api/ai/anomalies`, `api/ai/cma-draft`; `api/whatsapp/settings`, `api/whatsapp/broadcast`, `api/whatsapp/templates`; `api/cron/whatsapp-reminders`; client opt-out endpoint. UI: AI cards in the GST/notice views, a WhatsApp settings + broadcast page.
- **Config**: `vercel.json` (new cron + AI route maxDuration). **Env**: `ANTHROPIC_API_KEY`, `AI_MODEL` (default `claude-sonnet-4-6`); WhatsApp envs already exist from Phase 2.

## Non-goals

- Auto-filing or auto-sending anything to the GST portal — AI output is always advisory and human-approved.
- Native mobile, Zoho/bank importers (deferred phases).
- Inbound WhatsApp conversation handling / chatbot — this phase is outbound + on-demand AI only.
