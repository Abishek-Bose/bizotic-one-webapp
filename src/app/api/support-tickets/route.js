import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'

const STATUSES = ['OPEN', 'PENDING', 'RESOLVED', 'CLOSED']
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH']

// GET /api/support-tickets — list support tickets for the admin monitor page.
// Admin / sub-admin only. Supports status, priority, search, date-range, and
// pagination filters, and returns per-status counts for the summary cards.
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status')
    const priority = searchParams.get('priority')
    const search = searchParams.get('search')
    const from = searchParams.get('from')
    const to = searchParams.get('to')
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '20', 10)

    const where = {}
    if (status && STATUSES.includes(status)) where.status = status
    if (priority && PRIORITIES.includes(priority)) where.priority = priority
    if (search) {
      where.OR = [
        { subject: { contains: search, mode: 'insensitive' } },
        { message: { contains: search, mode: 'insensitive' } },
        { requesterName: { contains: search, mode: 'insensitive' } },
        { requesterEmail: { contains: search, mode: 'insensitive' } },
      ]
    }
    if (from || to) {
      where.createdAt = {}
      if (from) where.createdAt.gte = new Date(from)
      if (to) {
        const end = new Date(to)
        end.setHours(23, 59, 59, 999)
        where.createdAt.lte = end
      }
    }

    const [tickets, total, grouped] = await Promise.all([
      db.supportTicket.findMany({
        where,
        include: { assignedTo: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.supportTicket.count({ where }),
      // Status counts are unfiltered so the summary cards show the whole inbox.
      db.supportTicket.groupBy({ by: ['status'], _count: { _all: true } }),
    ])

    const stats = { total: 0, OPEN: 0, PENDING: 0, RESOLVED: 0, CLOSED: 0 }
    for (const g of grouped) {
      stats[g.status] = g._count._all
      stats.total += g._count._all
    }

    return NextResponse.json({ tickets, total, page, limit, totalPages: Math.ceil(total / limit), stats })
  } catch (err) {
    console.error('GET /api/support-tickets error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
