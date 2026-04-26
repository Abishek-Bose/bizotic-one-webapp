import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'

// GET /api/gst/overview
// Aggregates the GST workload into a single payload for the /admin/gst page.
// Counts: per-filing-type breakdown of pending / filed / overdue, plus the
// three workflow trackers and Suspend / Notice. Includes "due this week" and
// "filed this month" rollups so the dashboard can show urgency at a glance.
export async function GET() {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user) && user.role !== 'bdm') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const now = new Date()
  const startOfWeek = new Date(now)
  startOfWeek.setHours(0, 0, 0, 0)
  const endOfWeek = new Date(startOfWeek)
  endOfWeek.setDate(endOfWeek.getDate() + 7)
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1)

  // GST filings — group by filingType + status in one round-trip.
  const filingGroups = await prisma.gstFilingEntry.groupBy({
    by: ['filingType', 'status'],
    _count: { _all: true },
  })

  // "Due this week" = pending rows whose dueDate is in the next 7 days.
  const dueThisWeekRaw = await prisma.gstFilingEntry.groupBy({
    by: ['filingType'],
    _count: { _all: true },
    where: { status: 'PENDING', dueDate: { gte: startOfWeek, lt: endOfWeek } },
  })

  // "Filed this month" = rows that became FILED with filedDate in this month.
  const filedThisMonthRaw = await prisma.gstFilingEntry.groupBy({
    by: ['filingType'],
    _count: { _all: true },
    where: { status: 'FILED', filedDate: { gte: startOfMonth, lt: endOfMonth } },
  })

  const dueThisWeek = Object.fromEntries(dueThisWeekRaw.map(r => [r.filingType, r._count._all]))
  const filedThisMonth = Object.fromEntries(filedThisMonthRaw.map(r => [r.filingType, r._count._all]))

  // Pivot the per-status group into { filingType: { pending, filed, overdue, skipped } }.
  const filingByType = {}
  for (const r of filingGroups) {
    const t = r.filingType
    if (!filingByType[t]) filingByType[t] = { pending: 0, filed: 0, overdue: 0, skipped: 0, total: 0 }
    filingByType[t][r.status.toLowerCase()] = r._count._all
    filingByType[t].total += r._count._all
  }
  for (const t of Object.keys(filingByType)) {
    filingByType[t].dueThisWeek = dueThisWeek[t] || 0
    filingByType[t].filedThisMonth = filedThisMonth[t] || 0
  }

  // Workflow trackers — one count per (model, status) pair.
  const [regGroups, cancelGroups, form10Groups, suspendCount, noticeCount] = await Promise.all([
    prisma.gstRegistrationEntry.groupBy({ by: ['status'], _count: { _all: true } }),
    prisma.gstCancelEntry.groupBy({ by: ['status'], _count: { _all: true } }),
    prisma.form10Entry.groupBy({ by: ['status'], _count: { _all: true } }),
    prisma.gstSuspendEntry.count(),
    prisma.gstNoticeEntry.count(),
  ])

  const pivot = (groups) => {
    const out = { total: 0 }
    for (const g of groups) {
      out[g.status] = g._count._all
      out.total += g._count._all
    }
    return out
  }

    return NextResponse.json({
      asOf: now.toISOString(),
      filings: filingByType,
      registration: pivot(regGroups),
      cancel: pivot(cancelGroups),
      form10: pivot(form10Groups),
      suspend: { total: suspendCount },
      notice: { total: noticeCount },
    })
  } catch (err) {
    console.error('GET /api/gst/overview error:', err)
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 })
  }
}
