import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'

// GET /api/analytics/clients-at-risk?limit=20
// Top clients in this org by weighted overdue score:
//   score = overdueFilings × W1 + overdueTasks × W2 + overdueInvoiceAmount × W3
// Org-scoped via forOrg. Gated by analytics.view_team.
const W1 = 50  // overdue GST filings — high signal
const W2 = 20  // overdue tasks
const W3 = 0.001 // overdue invoice rupees (₹10k overdue ≈ 10 score points)

export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!(await userHasPermission(user, 'analytics.view_team'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const limit = Math.min(Math.max(parseInt(searchParams.get('limit') || '20', 10), 1), 100)
    const now = new Date()

    // Three parallel groupBy queries — one per signal. Note: Task.clientId and
    // Invoice.clientId are non-nullable in the schema, so we MUST NOT pass
    // `clientId: { not: null }` (Prisma rejects `not: null` on non-nullable
    // fields). Only GstFilingEntry.clientId is optional, so the null-guard
    // belongs there alone.
    const [overdueFilings, overdueTasks, overdueInvoices] = await Promise.all([
      db.gstFilingEntry.groupBy({
        by: ['clientId'],
        where: { status: { in: ['PENDING', 'OVERDUE'] }, dueDate: { lt: now }, clientId: { not: null } },
        _count: { _all: true },
      }),
      db.task.groupBy({
        by: ['clientId'],
        where: { status: { notIn: ['COMPLETED'] }, deadline: { lt: now } },
        _count: { _all: true },
      }),
      db.invoice.groupBy({
        by: ['clientId'],
        where: { status: { in: ['SENT', 'PARTIALLY_PAID', 'OVERDUE'] }, dueDate: { lt: now } },
        _sum: { grandTotal: true },
      }),
    ])

    const byClient = new Map()
    const ensure = (id) => {
      if (!byClient.has(id)) byClient.set(id, { clientId: id, overdueFilings: 0, overdueTasks: 0, overdueInvoiceAmount: 0 })
      return byClient.get(id)
    }
    for (const r of overdueFilings) if (r.clientId) ensure(r.clientId).overdueFilings = r._count._all
    for (const r of overdueTasks)   if (r.clientId) ensure(r.clientId).overdueTasks   = r._count._all
    for (const r of overdueInvoices) if (r.clientId) ensure(r.clientId).overdueInvoiceAmount = r._sum.grandTotal || 0

    // Compute scores, take top N, then hydrate client names + BDM in one query.
    const scored = Array.from(byClient.values())
      .map((r) => ({ ...r, score: Math.round(r.overdueFilings * W1 + r.overdueTasks * W2 + r.overdueInvoiceAmount * W3) }))
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)

    if (scored.length === 0) return NextResponse.json({ clients: [], weights: { W1, W2, W3 } })

    const clients = await db.client.findMany({
      where: { id: { in: scored.map((s) => s.clientId) } },
      select: { id: true, clientName: true, clientShortCode: true, bdm: { select: { id: true, name: true } } },
    })
    const cById = new Map(clients.map((c) => [c.id, c]))

    return NextResponse.json({
      clients: scored.map((s) => ({
        ...s,
        clientName: cById.get(s.clientId)?.clientName || '—',
        clientShortCode: cById.get(s.clientId)?.clientShortCode || '',
        bdm: cById.get(s.clientId)?.bdm || null,
      })),
      weights: { W1, W2, W3 },
    })
  } catch (err) {
    console.error('clients-at-risk error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
