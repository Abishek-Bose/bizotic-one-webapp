import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
// GET /api/analytics/executive-performance?range=weekly|monthly|yearly
// Returns array of { user, tasksCompleted, tasksOpen, revenue, conversionPct } for team_leader users
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const range = searchParams.get('range') || 'monthly'
    const fromParam = searchParams.get('from')
    const toParam = searchParams.get('to')

    let since
    let until
    if (fromParam || toParam) {
      since = fromParam ? new Date(fromParam) : new Date(0)
      until = toParam ? new Date(`${toParam}T23:59:59.999Z`) : new Date()
    } else {
      const now = new Date()
      since = new Date(now)
      until = now
      if (range === 'weekly') since.setDate(now.getDate() - 7)
      else if (range === 'yearly') since.setFullYear(now.getFullYear() - 1)
      else since.setMonth(now.getMonth() - 1)
    }

    const leaders = await db.user.findMany({
      where: { role: 'team_leader', isActive: true, isDeleted: false },
      select: { id: true, name: true, email: true },
    })

    const data = await Promise.all(
      leaders.map(async leader => {
        const [tasksCompleted, tasksOpen, totalTasks, invoices] = await Promise.all([
          db.task.count({
            where: {
              teamLeaderId: leader.id,
              status: 'COMPLETED',
              completedAt: { gte: since, lte: until },
            },
          }),
          db.task.count({
            where: {
              teamLeaderId: leader.id,
              status: { in: ['ASSIGNED', 'PROCESSING', 'ON_HOLD', 'REVISION'] },
            },
          }),
          db.task.count({
            where: { teamLeaderId: leader.id, createdAt: { gte: since, lte: until } },
          }),
          db.invoice.findMany({
            where: {
              status: 'PAID',
              invoiceDate: { gte: since, lte: until },
              task: { teamLeaderId: leader.id },
            },
            select: { grandTotal: true },
          }),
        ])

        const revenue = invoices.reduce((sum, inv) => sum + (inv.grandTotal || 0), 0)
        const conversionPct = totalTasks > 0 ? Math.round((tasksCompleted / totalTasks) * 1000) / 10 : 0

        return {
          user: { id: leader.id, name: leader.name, email: leader.email },
          tasksCompleted,
          tasksOpen,
          revenue,
          conversionPct,
        }
      })
    )

    data.sort((a, b) => b.revenue - a.revenue)

    return NextResponse.json({ data })
  } catch (err) {
    console.error('executive-performance error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
