import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'

// GET /api/dashboard/stats — single unified endpoint that powers every
// role's dashboard.
//
// Each role used to fan out 3-7 separate fetches (clients, tasks, billing,
// invoices, revenue/weekly, revenue/monthly, by-client, auth/me, teams/...)
// and then filter/reduce the resulting arrays in the browser. Vercel Fluid
// Compute bills per invocation, so each unused dashboard mount was burning
// 3-7 functions.
//
// Now: a single invocation, server-side SQL aggregates for counts/sums,
// and only the tasks array comes back as full rows for the child widgets
// (DeadlineAlerts, TaskPipeline, TasksOverview).
//
// Response shape varies by role:
//   admin / sub-admin → counts (company-wide) + revenue + billing + tasks
//   bdm              → counts (scoped to my clients/tasks) + revenue + billing + tasks
//   team_leader      → counts (my tasks) + tasks
//   team_member      → counts (my tasks) + tasks + totalFiles
//
// Heavy revenue chart data (weekly/monthly/by-client) stays on its own
// endpoints — those are already small aggregation calls and folding them
// here would couple unrelated concerns.

const ALL_STATUSES = ['ASSIGNED', 'PROCESSING', 'COMPLETED', 'ON_HOLD', 'REVISION']

const TASK_INCLUDE = {
  client: { select: { id: true, clientName: true, clientShortCode: true } },
  assignedBy: { select: { id: true, name: true } },
  teamLeader: { select: { id: true, name: true } },
  _count: { select: { files: true } },
}

// Collapse [{status, _count: { id }}] into { ASSIGNED: 0, PROCESSING: 0, ... }
// with every status present so the UI never has to handle undefined.
function statusCountsFromGroup(group) {
  const out = Object.fromEntries(ALL_STATUSES.map(s => [s, 0]))
  for (const row of group) {
    if (row.status in out) out[row.status] = row._count.id
  }
  return out
}

async function adminStats(db) {
  const [
    totalClients,
    statusGroup,
    legacyPendingBills,
    legacyRevenueAgg,
    invoiceByStatus,
    tasks,
  ] = await Promise.all([
    db.client.count(),
    db.task.groupBy({ by: ['status'], _count: { id: true } }),
    db.billing.count({ where: { paymentStatus: 'PENDING' } }),
    db.billing.aggregate({ where: { paymentStatus: 'PAID' }, _sum: { amount: true } }),
    db.invoice.groupBy({ by: ['status'], _sum: { grandTotal: true } }),
    db.task.findMany({ take: 1000, orderBy: { createdAt: 'desc' }, include: TASK_INCLUDE }),
  ])

  const statusCounts = statusCountsFromGroup(statusGroup)
  const totalTasks = Object.values(statusCounts).reduce((s, n) => s + n, 0)

  let invoiced = 0, collected = 0, overdue = 0, newPendingCount = 0
  for (const row of invoiceByStatus) {
    const sum = row._sum.grandTotal || 0
    if (row.status !== 'CANCELLED') invoiced += sum
    if (row.status === 'PAID') collected += sum
    if (row.status === 'OVERDUE') overdue += sum
    if (['SENT', 'PARTIALLY_PAID', 'OVERDUE'].includes(row.status)) newPendingCount++
  }

  // Combine legacy Billing + new Invoice so revenue cards reflect both.
  // Legacy Billing is empty in installations that have moved to Invoice.
  const totalRevenue = (legacyRevenueAgg._sum.amount || 0) + collected
  const pendingBills = legacyPendingBills + newPendingCount

  return {
    counts: {
      totalClients,
      totalTasks,
      runningTasks: statusCounts.PROCESSING,
      completedTasks: statusCounts.COMPLETED,
      assignedTasks: statusCounts.ASSIGNED,
      onHoldTasks: statusCounts.ON_HOLD,
      revisionTasks: statusCounts.REVISION,
      pendingBills,
      statusCounts,
    },
    revenue: { total: totalRevenue },
    billing: {
      invoiced,
      collected,
      outstanding: invoiced - collected,
      overdue,
    },
    tasks,
  }
}

async function bdmStats(db, user) {
  // BDM sees their own clients + tasks where they're creator or assignee.
  const taskWhere = { OR: [{ assignedById: user.id }, { teamLeaderId: user.id }] }
  const clientWhere = { bdmId: user.id }
  // Billing/Invoice scope: invoices for the BDM's clients.
  const billingWhere = { client: { bdmId: user.id } }
  const invoiceWhere = { client: { bdmId: user.id } }

  const [
    totalClients,
    statusGroup,
    legacyPendingBills,
    legacyRevenueAgg,
    legacyPendingAmountAgg,
    invoiceByStatus,
    tasks,
  ] = await Promise.all([
    db.client.count({ where: clientWhere }),
    db.task.groupBy({ by: ['status'], where: taskWhere, _count: { id: true } }),
    db.billing.count({ where: { ...billingWhere, paymentStatus: 'PENDING' } }),
    db.billing.aggregate({ where: { ...billingWhere, paymentStatus: 'PAID' }, _sum: { amount: true } }),
    db.billing.aggregate({ where: { ...billingWhere, paymentStatus: 'PENDING' }, _sum: { amount: true } }),
    db.invoice.groupBy({ by: ['status'], where: invoiceWhere, _sum: { grandTotal: true } }),
    db.task.findMany({ where: taskWhere, take: 1000, orderBy: { createdAt: 'desc' }, include: TASK_INCLUDE }),
  ])

  const statusCounts = statusCountsFromGroup(statusGroup)
  const totalTasks = Object.values(statusCounts).reduce((s, n) => s + n, 0)

  let invoiced = 0, collected = 0, overdue = 0, newPendingCount = 0, newPendingAmount = 0
  for (const row of invoiceByStatus) {
    const sum = row._sum.grandTotal || 0
    if (row.status !== 'CANCELLED') invoiced += sum
    if (row.status === 'PAID') collected += sum
    if (row.status === 'OVERDUE') overdue += sum
    if (['SENT', 'PARTIALLY_PAID', 'OVERDUE'].includes(row.status)) {
      newPendingCount++
      newPendingAmount += sum
    }
  }

  // Combine legacy Billing + new Invoice so revenue cards reflect both.
  // Legacy Billing is empty in installations that have moved to Invoice.
  const totalRevenue = (legacyRevenueAgg._sum.amount || 0) + collected
  const pendingBills = legacyPendingBills + newPendingCount
  const pendingAmount = (legacyPendingAmountAgg._sum.amount || 0) + newPendingAmount

  return {
    counts: {
      totalClients,
      totalTasks,
      runningTasks: statusCounts.PROCESSING,
      completedTasks: statusCounts.COMPLETED,
      assignedTasks: statusCounts.ASSIGNED,
      onHoldTasks: statusCounts.ON_HOLD,
      revisionTasks: statusCounts.REVISION,
      pendingBills,
      statusCounts,
    },
    revenue: {
      total: totalRevenue,
      pendingAmount,
    },
    billing: {
      invoiced,
      collected,
      outstanding: invoiced - collected,
      overdue,
    },
    tasks,
  }
}

async function memberStats(db, user) {
  // Leader / Member: the same scope rule as /api/tasks for non-admin —
  // tasks the user created or was assigned. Counts come pre-aggregated
  // so the dashboard doesn't filter the array client-side anymore.
  const taskWhere = { OR: [{ assignedById: user.id }, { teamLeaderId: user.id }] }

  const [statusGroup, overdueCount, tasks] = await Promise.all([
    db.task.groupBy({ by: ['status'], where: taskWhere, _count: { id: true } }),
    db.task.count({
      where: {
        ...taskWhere,
        deadline: { lt: new Date() },
        status: { not: 'COMPLETED' },
      },
    }),
    db.task.findMany({ where: taskWhere, take: 1000, orderBy: { createdAt: 'desc' }, include: TASK_INCLUDE }),
  ])

  const statusCounts = statusCountsFromGroup(statusGroup)
  const totalTasks = Object.values(statusCounts).reduce((s, n) => s + n, 0)
  // Files count is just for the member dashboard but it's cheap to derive.
  const totalFiles = tasks.reduce((sum, t) => sum + (t._count?.files || 0), 0)

  return {
    counts: {
      totalTasks,
      assignedTasks: statusCounts.ASSIGNED,
      runningTasks: statusCounts.PROCESSING,
      processingTasks: statusCounts.PROCESSING, // member dashboard uses this name
      completedTasks: statusCounts.COMPLETED,
      onHoldTasks: statusCounts.ON_HOLD,
      revisionTasks: statusCounts.REVISION,
      overdueTasks: overdueCount,
      totalFiles,
      statusCounts,
    },
    tasks,
  }
}

export async function GET() {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

    let payload
    if (isAdmin(user)) {
      payload = await adminStats(db)
    } else if (user.role === 'bdm') {
      payload = await bdmStats(db, user)
    } else if (user.role === 'team_leader' || user.role === 'team_member') {
      payload = await memberStats(db, user)
    } else {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Client-side caching: 30s private cache so a back-button or quick
    // refresh hits the browser cache rather than re-running the function.
    // Not safe for CDN (per-user data) — Cache-Control private only.
    return NextResponse.json(payload, {
      headers: { 'Cache-Control': 'private, max-age=30' },
    })
  } catch (err) {
    console.error('GET /api/dashboard/stats error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
