import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getPortalUser, portalScope } from '@/lib/portalAuth'

// GET /api/portal/deadlines — the client's upcoming GST filing + task deadlines,
// bucketed by urgency. Read-only projection of existing data (no new store).
const DUE_SOON_DAYS = 7

export async function GET() {
  const portalUser = await getPortalUser()
  if (!portalUser) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const scope = portalScope(portalUser) // { organizationId, clientId }

  const [filings, tasks] = await Promise.all([
    prisma.gstFilingEntry.findMany({
      where: { ...scope, status: { in: ['PENDING', 'OVERDUE'] }, dueDate: { not: null } },
      orderBy: { dueDate: 'asc' },
      take: 100,
      select: { id: true, filingType: true, month: true, dueDate: true, status: true },
    }),
    prisma.task.findMany({
      where: { ...scope, status: { notIn: ['COMPLETED'] }, deadline: { not: null } },
      orderBy: { deadline: 'asc' },
      take: 100,
      select: { id: true, category: true, description: true, status: true, deadline: true },
    }),
  ])

  const now = new Date()
  const soonCutoff = new Date(now)
  soonCutoff.setDate(soonCutoff.getDate() + DUE_SOON_DAYS)

  const items = [
    ...filings.map((f) => ({
      id: `f-${f.id}`,
      kind: 'GST filing',
      title: f.filingType,
      subtitle: new Date(f.month).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }),
      due: f.dueDate,
      status: f.status,
    })),
    ...tasks.map((t) => ({
      id: `t-${t.id}`,
      kind: 'Task',
      title: t.category,
      subtitle: t.description || '',
      due: t.deadline,
      status: t.status,
    })),
  ]

  const buckets = { overdue: [], dueSoon: [], upcoming: [] }
  for (const it of items) {
    const d = new Date(it.due)
    if (d < now) buckets.overdue.push(it)
    else if (d <= soonCutoff) buckets.dueSoon.push(it)
    else buckets.upcoming.push(it)
  }
  const byDue = (a, b) => new Date(a.due) - new Date(b.due)
  buckets.overdue.sort(byDue)
  buckets.dueSoon.sort(byDue)
  buckets.upcoming.sort(byDue)

  return NextResponse.json(buckets)
}
