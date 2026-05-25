import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'

// GET /api/activity — Get activity log with filters and pagination
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const taskId = searchParams.get('taskId')
    const action = searchParams.get('action')
    const userId = searchParams.get('userId')
    const from = searchParams.get('from')
    const to = searchParams.get('to')
    const search = searchParams.get('search')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')

    const where = {}
    if (taskId) where.taskId = taskId
    if (action) where.action = action
    if (userId) where.userId = userId

    // Date range filter
    if (from || to) {
      where.createdAt = {}
      if (from) where.createdAt.gte = new Date(from)
      if (to) {
        const toDate = new Date(to)
        toDate.setHours(23, 59, 59, 999)
        where.createdAt.lte = toDate
      }
    }

    // Search in details
    if (search) {
      where.OR = [
        { details: { contains: search } },
        { user: { name: { contains: search } } },
        { task: { client: { clientName: { contains: search } } } },
        { task: { category: { contains: search } } },
      ]
    }

    // Role-based filtering
    if (user.role === 'bdm') {
      where.task = { ...where.task, assignedById: user.id }
    } else if (user.role === 'team_leader') {
      where.task = { ...where.task, teamLeaderId: user.id }
    } else if (user.role === 'team_member') {
      where.task = { ...where.task, teamLeaderId: user.id }
    }

    const [activities, total] = await Promise.all([
      db.activity.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, role: true } },
          task: {
            select: {
              id: true,
              category: true,
              client: { select: { clientName: true, clientShortCode: true } }
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.activity.count({ where }),
    ])

    return NextResponse.json({
      activities,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
