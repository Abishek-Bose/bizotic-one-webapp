import { NextResponse } from 'next/server'
import { getAuthUser } from '@/lib/auth'
import { assertAiEnabled, PlanLimitError } from '@/lib/plans'
import { isAiConfigured, runAi, recordAiUsage } from '@/lib/ai'
import { SYSTEM_PROMPTS } from '@/lib/aiPrompts'

// POST /api/ai/cma-draft  { inputs, useOpus? }
// Returns an editable CMA-style draft from user-supplied financials. Advisory.
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

    try {
      await assertAiEnabled(user.organizationId)
    } catch (e) {
      if (e instanceof PlanLimitError) {
        return NextResponse.json({ error: e.message, code: e.code, upgrade: true }, { status: 402 })
      }
      throw e
    }

    if (!isAiConfigured()) {
      return NextResponse.json({ error: 'AI is not configured', configured: false }, { status: 503 })
    }

    const body = await req.json().catch(() => ({}))
    const inputs = body?.inputs
    if (!inputs || (typeof inputs === 'object' && Object.keys(inputs).length === 0)) {
      return NextResponse.json({ error: 'Financial inputs are required' }, { status: 400 })
    }

    // CMA reasoning benefits from a stronger model; let the caller opt into Opus.
    const model = body?.useOpus ? 'claude-opus-4-7' : undefined
    const inputText = typeof inputs === 'string' ? inputs : JSON.stringify(inputs, null, 2)

    const result = await runAi({
      system: SYSTEM_PROMPTS['cma-draft'],
      messages: [{ role: 'user', content: `Generate a draft CMA report from these financial inputs:\n\n${inputText}` }],
      model,
      maxTokens: 8192,
    })

    if (!result.ok) {
      return NextResponse.json({ error: 'AI request failed', reason: result.reason }, { status: 502 })
    }

    await recordAiUsage(user.organizationId, {
      userId: user.id, feature: 'cma-draft', model: result.model, usage: result.usage,
    })

    return NextResponse.json({ text: result.text, advisory: true })
  } catch (err) {
    return NextResponse.json({ error: 'Server error', details: err?.message }, { status: 500 })
  }
}
