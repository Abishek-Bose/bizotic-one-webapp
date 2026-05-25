// Thin Anthropic wrapper with a never-throws contract, mirroring the soft-fail
// posture of src/lib/whatsapp.js and src/lib/pusher.js: when no key is set or
// the API errors, AI features degrade gracefully and the rest of the app keeps
// working. All AI here is ADVISORY — callers show drafts a human reviews and
// explicitly accepts; nothing is ever auto-filed or auto-sent.
//
// The large, static system prompt is sent with `cache_control` so repeated
// calls (notice triage, anomaly narration) hit Anthropic's prompt cache; only
// the variable per-request content is uncached.
//
// ENV:
//   ANTHROPIC_API_KEY   required to enable AI features
//   AI_MODEL            model override (default: claude-sonnet-4-6)
import Anthropic from '@anthropic-ai/sdk'
import prisma from '@/lib/prisma'

const API_KEY = process.env.ANTHROPIC_API_KEY
const DEFAULT_MODEL = process.env.AI_MODEL || 'claude-sonnet-4-6'

let client = null
function getClient() {
  if (!API_KEY) return null
  if (!client) client = new Anthropic({ apiKey: API_KEY })
  return client
}

export function isAiConfigured() {
  return Boolean(API_KEY)
}

// Run a single advisory completion. Returns { ok, text, usage, model } on
// success or { ok: false, reason } on missing key / API error — never throws.
export async function runAi({ system, messages, model, maxTokens = 4096 }) {
  const c = getClient()
  if (!c) return { ok: false, reason: 'not_configured' }
  try {
    const res = await c.messages.create({
      model: model || DEFAULT_MODEL,
      max_tokens: maxTokens,
      system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
      messages,
    })
    const text = res.content
      .filter((b) => b.type === 'text')
      .map((b) => b.text)
      .join('\n')
      .trim()
    return { ok: true, text, usage: res.usage, model: res.model }
  } catch (err) {
    console.error('[ai] call failed (non-fatal):', err?.message || err)
    return { ok: false, reason: 'error', error: err?.message }
  }
}

// Record per-org token usage for metering/billing. Never throws — a logging
// failure must not break the user-facing AI response.
export async function recordAiUsage(organizationId, { userId, feature, model, usage } = {}) {
  if (!organizationId) return
  try {
    await prisma.aiUsage.create({
      data: {
        organizationId,
        userId: userId || null,
        feature: feature || 'unknown',
        model: model || DEFAULT_MODEL,
        inputTokens: usage?.input_tokens ?? 0,
        outputTokens: usage?.output_tokens ?? 0,
      },
    })
  } catch (err) {
    console.error('[ai] usage log failed (non-fatal):', err?.message || err)
  }
}
