import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { assertAiEnabled, PlanLimitError } from '@/lib/plans'
import { isAiConfigured, runAi, recordAiUsage } from '@/lib/ai'
import { SYSTEM_PROMPTS } from '@/lib/aiPrompts'

// POST /api/ai/notice-summary  { noticeId }
// Advisory only: returns a summary + draft reply for a GST notice the user can
// edit and explicitly accept. Never writes to the notice record.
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

    const { noticeId } = await req.json().catch(() => ({}))
    if (!noticeId) return NextResponse.json({ error: 'noticeId is required' }, { status: 400 })

    const db = forOrg(user.organizationId)
    const notice = await db.gstNoticeEntry.findUnique({ where: { id: noticeId } })
    if (!notice) return NextResponse.json({ error: 'Notice not found' }, { status: 404 })

    // Only the caller's-org notice fields go into the prompt.
    const facts = [
      `Client name: ${notice.clientName || '—'}`,
      `Firm name: ${notice.firmName || '—'}`,
      `GSTIN: ${notice.gstNo || '—'}`,
      `Period: ${notice.month || '—'} ${notice.year || ''}`.trim(),
      `Notice type: ${notice.noticeType || '—'}`,
      `Notice date: ${notice.noticeDate ? new Date(notice.noticeDate).toISOString().slice(0, 10) : '—'}`,
      `Reply-by date: ${notice.lastReplyDate ? new Date(notice.lastReplyDate).toISOString().slice(0, 10) : '—'}`,
      `Action/status: ${notice.action || '—'}${notice.actionOther ? ` (${notice.actionOther})` : ''}`,
      `Notes/details: ${notice.notes || '—'}`,
    ].join('\n')

    const result = await runAi({
      system: SYSTEM_PROMPTS['notice-summary'],
      messages: [{ role: 'user', content: `Summarize this GST notice and draft a reply.\n\n${facts}` }],
    })

    if (!result.ok) {
      return NextResponse.json({ error: 'AI request failed', reason: result.reason }, { status: 502 })
    }

    await recordAiUsage(user.organizationId, {
      userId: user.id,
      feature: 'notice-summary',
      model: result.model,
      usage: result.usage,
    })

    return NextResponse.json({ text: result.text, advisory: true })
  } catch (err) {
    return NextResponse.json({ error: 'Server error', details: err?.message }, { status: 500 })
  }
}
