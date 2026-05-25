import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'

// GET /api/analytics/practice-ops
// One payload for the Practice Operations dashboard: KPI totals + per-staff
// workload. Org-scoped via forOrg. Gated by analytics.view_team.
//
// Computed in a BOUNDED number of queries (not one per user) — explicitly
// fixes the N+1 in /api/analytics/executive-performance.
export async function GET() {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!(await userHasPermission(user, 'analytics.view_team'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const now = new Date()
    const weekEnd = new Date(now); weekEnd.setDate(weekEnd.getDate() + 7)

    // Staff in this org (anyone who can own a filing or task).
    const staff = await db.user.findMany({
      where: { isActive: true, isDeleted: false },
      select: { id: true, name: true, role: true },
    })
    const staffById = new Map(staff.map((s) => [s.id, s]))

    // All open filings in scope, joined with the client.bdmId fallback owner.
    const openFilings = await db.gstFilingEntry.findMany({
      where: { status: { in: ['PENDING', 'OVERDUE'] } },
      select: { id: true, dueDate: true, status: true, assignedToId: true, client: { select: { bdmId: true } }, accountingClient: { select: { bdmId: true } } },
    })

    // All open tasks in scope.
    const openTasks = await db.task.findMany({
      where: { status: { notIn: ['COMPLETED'] } },
      select: { id: true, deadline: true, teamLeaderId: true },
    })

    // Aggregate KPI totals + per-staff buckets (incl. an "unassigned" bucket).
    const kpis = { filingsOverdue: 0, filingsDueThisWeek: 0, filingsPending: 0, tasksOverdue: 0, tasksDueThisWeek: 0 }
    const byUser = new Map() // userId|'unassigned' -> { filingsOverdue, filingsDueThisWeek, filingsPending, tasksOverdue, tasksDueThisWeek }
    const bucket = (key) => {
      if (!byUser.has(key)) byUser.set(key, { filingsOverdue: 0, filingsDueThisWeek: 0, filingsPending: 0, tasksOverdue: 0, tasksDueThisWeek: 0 })
      return byUser.get(key)
    }

    for (const f of openFilings) {
      kpis.filingsPending++
      const overdue = f.status === 'OVERDUE' || (f.dueDate && new Date(f.dueDate) < now)
      const dueSoon = !overdue && f.dueDate && new Date(f.dueDate) <= weekEnd
      if (overdue) kpis.filingsOverdue++
      if (dueSoon) kpis.filingsDueThisWeek++
      const owner = f.assignedToId || f.client?.bdmId || f.accountingClient?.bdmId || 'unassigned'
      const b = bucket(owner)
      b.filingsPending++
      if (overdue) b.filingsOverdue++
      if (dueSoon) b.filingsDueThisWeek++
    }

    for (const t of openTasks) {
      const overdue = t.deadline && new Date(t.deadline) < now
      const dueSoon = !overdue && t.deadline && new Date(t.deadline) <= weekEnd
      if (overdue) kpis.tasksOverdue++
      if (dueSoon) kpis.tasksDueThisWeek++
      const owner = t.teamLeaderId || 'unassigned'
      const b = bucket(owner)
      if (overdue) b.tasksOverdue++
      if (dueSoon) b.tasksDueThisWeek++
    }

    const workload = Array.from(byUser.entries()).map(([key, counts]) => {
      const s = key !== 'unassigned' ? staffById.get(key) : null
      return {
        userId: key,
        name: s ? s.name : 'Unassigned',
        role: s ? s.role : null,
        ...counts,
      }
    }).sort((a, b) => (b.filingsOverdue + b.tasksOverdue) - (a.filingsOverdue + a.tasksOverdue))

    return NextResponse.json({ kpis, workload })
  } catch (err) {
    console.error('practice-ops error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
