## Context

The app has org-scoped GST data (`GstNoticeEntry`, `GstFilingEntry`, `Client`, invoices) reachable via `forOrg`, the Phase-2 never-throws WhatsApp helper (`src/lib/whatsapp.js`, provider switch + soft-fail), SES email, the key-gated cron pattern (`api/cron/*`, `?key=JWT_SECRET`), and a plan/limits layer (`src/lib/plans.js`) with a per-org metering precedent (GST notice-fetch credits). Phase 4 adds an LLM lane and outbound client messaging on top — both must degrade gracefully when unconfigured and never act without human approval.

## Goals / Non-Goals

**Goals:** advisory AI for GST notices/anomalies/CMA drafts (metered, plan-gated, editable), and opt-in outbound WhatsApp (reminders, nudges, broadcasts) with consent + audit. Both safe-by-default when keys are missing.

**Non-Goals:** auto-filing/auto-submitting to the GST portal, inbound chatbot, native mobile, other importers.

## Decisions

### 1. AI is advisory only — never writes to compliance tables or files anything
AI endpoints return drafts/suggestions to the UI; a human edits and explicitly saves/sends. Outputs are not written onto `GstNoticeEntry`/`GstFilingEntry` automatically (optionally persisted to a generic `AiDraft`/notes the user accepts). 
- **Why:** compliance correctness and liability — an LLM hint must never become a filed return or a sent reply without review. This also keeps the feature legally defensible ("assist", not "advice").

### 2. `src/lib/ai.js` wraps the Anthropic API with prompt caching and a never-throws contract
A thin client over `@anthropic-ai/sdk`: `isAiConfigured()`, `runAi({ feature, system, messages, model })`. The large, static **system prompt** (role, India GST context, output format) is sent with `cache_control` so repeated calls hit the prompt cache; only the variable per-request content (the notice text, the filing rows) is uncached. Default model `claude-sonnet-4-6` (`AI_MODEL` override; Opus available for CMA drafts). On missing key or API error it returns `{ ok:false, reason }` without throwing.
- **Why:** prompt caching cuts cost/latency materially when the system prompt dwarfs the input (notice triage, anomaly checks run the same instructions repeatedly). Never-throws keeps GST pages working if the AI key is absent.
- **Alternative considered:** call Anthropic inline per route. Rejected — centralizing caching, model selection, usage logging and the soft-fail in one helper avoids drift across endpoints.

### 3. AI usage is metered per org and plan-gated, mirroring GST credits
Every AI call writes an `AiUsage` row (org, feature, input/output tokens). `src/lib/plans.js` gains an `aiEnabled` flag (and optional monthly token allowance) per plan; `assertAiEnabled(org)` guards the routes. Over-allowance behavior follows the Phase-1 decision style (allow + record, surface usage) rather than a hard cut mid-draft.
- **Why:** AI has real per-call cost; metering makes it a priceable feature and prevents abuse, reusing the established credit pattern.

### 4. Anomaly detection is deterministic-first, AI-second
Cheap, rule-based checks run in code (e.g. a filed GSTR-1 month with no matching 3B, gaps in expected monthly periods, status=OVERDUE past due date). The AI pass only *explains/prioritizes* the rule hits in plain language. 
- **Why:** rules are free, fast, and reliable; the LLM adds readable narrative, not the detection itself — avoids hallucinated "anomalies" and keeps cost down.

### 5. WhatsApp automation is opt-in, consent-aware, and audited
`WhatsAppSetting` (per org) toggles each automation and holds the sender. Outbound sends go through the existing helper and write a `WhatsAppMessage` audit row (org, clientId, to, template, status). `ClientCommsConsent` records per-client opt-out; the sender skips opted-out clients and every broadcast includes opt-out guidance. Reminders run via a new `api/cron/whatsapp-reminders` (key-gated, daily) computing due GST deadlines / overdue invoices per org and sending the enabled templates once per (client, template, period) via the audit log as the idempotency guard.
- **Why:** outbound messaging carries spam/consent risk (DLT/WhatsApp policy). Consent + audit + idempotency are mandatory, and reuse the cron + send-log patterns already in the codebase.
- **Trade-off:** true WhatsApp template approval (DLT) is provider-side; we store template *content* and assume the provider handles approval — documented for the operator.

### 6. Broadcasts are bounded and rate-aware
A broadcast targets a selected client list (filtered, opt-out excluded), sends sequentially with small delays, caps batch size, and records each send. No unbounded blast.
- **Why:** protect the sender number's reputation and stay within provider rate limits; the never-throws helper means one failed recipient doesn't abort the batch.

## Risks / Trade-offs

- **AI hallucination on compliance** → advisory-only, human-approved, deterministic anomaly detection with AI only narrating; clear "AI-generated, verify before use" labelling. Mitigation is a hard product rule, not a toggle.
- **AI cost blowout** → prompt caching, Sonnet default, per-org `AiUsage` metering + plan gate, token allowance surfaced in the usage badge.
- **AI/WhatsApp keys missing or provider down** → both libs never throw; features show "not configured" and the rest of the app is unaffected.
- **WhatsApp spam / consent violations** → opt-in settings, per-client opt-out, audit log, opt-out text in broadcasts, rate-limited sends.
- **Duplicate reminders** → idempotency on `(clientId, template, period)` in the audit log; cron safe to re-run.
- **Tenant leakage in AI prompts** → AI routes resolve data via `forOrg(user.organizationId)`; only the caller's org data is ever placed in a prompt.

## Migration Plan

1. Add models (additive, empty); `db push` + generate.
2. Ship `src/lib/ai.js` + `aiPrompts.js`; AI endpoints + UI cards (gated, advisory).
3. Ship WhatsApp settings/templates + audit model + opt-out.
4. Ship broadcast send + the reminders cron; tune `vercel.json`.
No backfill. Rollback = unset keys / disable flags; Phases 1–3 unaffected.

## Open Questions

- Add `@anthropic-ai/sdk` dependency, or call the Anthropic REST API via `fetch` (as we did for Razorpay to avoid a dependency)? (Assumption: use the SDK for prompt-caching ergonomics; fall back to `fetch` if install is unavailable.)
- Meter AI by token allowance per plan, or just on/off + log usage for now? (Assumption: on/off flag + usage logging this phase; token allowances later.)
- Should reminders also send via SES email as a fallback when a client has opted out of WhatsApp? (Assumption: yes — email fallback for opted-out/unreachable clients.)
