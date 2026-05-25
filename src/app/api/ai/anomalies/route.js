import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { assertAiEnabled, PlanLimitError } from '@/lib/plans'
import { isAiConfigured, runAi, recordAiUsage } from '@/lib/ai'
import { SYSTEM_PROMPTS } from '@/lib/aiPrompts'

// Deterministic anomaly detection over an org's GST filings. The AI never
// detects anomalies — it only narrates the rule hits below (design decision 4).
function detectAnomalies(filings) {
  const anomalies = []
  const now = new Date()
  const monthKey = (d) => new Date(d).toISOString().slice(0, 7) // YYYY-MM

  // Group filings by client for cross-form comparison.
  const byClient = new Map()
  for (const f of filings) {
    const key = f.accountingClientId || f.clientId || f.clientName || 'unknown'
    if (!byClient.has(key)) byClient.set(key, { name: f.clientName, rows: [] })
    byClient.get(key).rows.push(f)
  }

  for (const { name, rows } of byClient.values()) {
    // Rule 1: a filed GSTR-1 period with no corresponding GSTR-3B.
    const filed3bMonths = new Set(
      rows.filter((r) => /GSTR3B/.test(r.filingType) && r.status === 'FILED').map((r) => monthKey(r.month))
    )
    for (const r of rows) {
      if (/GSTR1/.test(r.filingType) && r.status === 'FILED' && !filed3bMonths.has(monthKey(r.month))) {
        anomalies.push({
          client: name,
          type: 'GSTR1_WITHOUT_3B',
          detail: `GSTR-1 filed for ${monthKey(r.month)} but no matching GSTR-3B is filed.`,
        })
      }
    }

    // Rule 2: overdue — past due date and not filed.
    for (const r of rows) {
      if (r.status !== 'FILED' && r.status !== 'SKIPPED' && r.dueDate && new Date(r.dueDate) < now) {
        anomalies.push({
          client: name,
          type: 'OVERDUE',
          detail: `${r.filingType} for ${monthKey(r.month)} is past its due date (${new Date(r.dueDate).toISOString().slice(0, 10)}) and not filed (status ${r.status}).`,
        })
      }
    }
  }
  return anomalies
}

// POST /api/ai/anomalies  — flags filing anomalies (rules) + AI narration.
export async function POST() {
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

    const db = forOrg(user.organizationId)
    const filings = await db.gstFilingEntry.findMany({
      select: {
        filingType: true, clientId: true, accountingClientId: true,
        clientName: true, month: true, dueDate: true, status: true,
      },
      orderBy: { month: 'desc' },
      take: 2000,
    })

    const anomalies = detectAnomalies(filings)

    // No rule hits → report none. Never let the AI invent anomalies.
    if (anomalies.length === 0) {
      return NextResponse.json({ anomalies: [], text: '', advisory: true })
    }

    // AI narration is optional — if unconfigured, still return the rule hits.
    let text = ''
    if (isAiConfigured()) {
      const list = anomalies
        .map((a, i) => `${i + 1}. [${a.type}] ${a.client}: ${a.detail}`)
        .join('\n')
      const result = await runAi({
        system: SYSTEM_PROMPTS.anomalies,
        messages: [{ role: 'user', content: `Detected anomalies (already found by deterministic rules — explain and prioritize only these):\n\n${list}` }],
      })
      if (result.ok) {
        text = result.text
        await recordAiUsage(user.organizationId, {
          userId: user.id, feature: 'anomalies', model: result.model, usage: result.usage,
        })
      }
    }

    return NextResponse.json({ anomalies, text, advisory: true })
  } catch (err) {
    return NextResponse.json({ error: 'Server error', details: err?.message }, { status: 500 })
  }
}
