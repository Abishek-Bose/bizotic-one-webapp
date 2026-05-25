import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'
// GET /api/attendance — List attendance records
// Query params: userId (admin only), month, year, page, limit
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const month = parseInt(searchParams.get('month'), 10)
    const year = parseInt(searchParams.get('year'), 10)
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '50', 10)
    const requestedUserId = searchParams.get('userId')

    // attendance.view_all lets a user query other users' attendance.
    // Without it, the request is silently scoped to the caller's own records.
    const canViewAll = await userHasPermission(user, 'attendance.view_all')

    if (!canViewAll && !(await userHasPermission(user, 'attendance.view_own'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const userId = canViewAll && requestedUserId ? requestedUserId : user.id

    const where = {}

    if (canViewAll && requestedUserId === 'all') {
      // no userId filter — see everyone
    } else {
      where.userId = userId
    }

    // Date range filter
    if (month && year) {
      const start = new Date(year, month - 1, 1)
      const end = new Date(year, month, 0, 23, 59, 59, 999)
      where.date = { gte: start, lte: end }
    } else if (year) {
      const start = new Date(year, 0, 1)
      const end = new Date(year, 11, 31, 23, 59, 59, 999)
      where.date = { gte: start, lte: end }
    }

    const [records, total] = await Promise.all([
      db.attendance.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, role: true, profilePicture: true } },
        },
        orderBy: { date: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.attendance.count({ where }),
    ])

    // Calculate summary
    const allRecords = month && year
      ? await db.attendance.findMany({ where, select: { status: true, totalHours: true, isLate: true } })
      : records

    const summary = {
      present: allRecords.filter(r => r.status === 'PRESENT').length,
      absent: allRecords.filter(r => r.status === 'ABSENT').length,
      halfDay: allRecords.filter(r => r.status === 'HALF_DAY').length,
      late: allRecords.filter(r => r.isLate).length,
      totalHours: Math.round(allRecords.reduce((sum, r) => sum + (r.totalHours || 0), 0) * 100) / 100,
    }

    return NextResponse.json({
      records,
      summary,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    })
  } catch (err) {
    console.error('Attendance list error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
