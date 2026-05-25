import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
import { notify } from '@/lib/notify'
const LEAVE_TYPES = ['CASUAL', 'SICK', 'ANNUAL', 'UNPAID', 'OTHER']
const STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED']

// GET /api/leave-requests
// Admin: returns ALL requests. Others: only their own.
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status')
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '50', 10)

    const where = {}
    if (!isAdmin(user)) where.userId = user.id
    if (status) where.status = status

    const [requests, total] = await Promise.all([
      db.leaveRequest.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, email: true, role: true, employeeId: true } },
          reviewedBy: { select: { id: true, name: true } },
        },
        orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.leaveRequest.count({ where }),
    ])

    return NextResponse.json({ requests, total, page, limit, totalPages: Math.ceil(total / limit) })
  } catch (err) {
    console.error('GET /api/leave-requests error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// POST /api/leave-requests — any authenticated user applies for leave.
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

    const body = await req.json()
    const { leaveType, startDate, endDate, reason } = body

    if (!startDate || !endDate || !reason?.trim()) {
      return NextResponse.json({ error: 'startDate, endDate and reason are required' }, { status: 400 })
    }
    if (leaveType && !LEAVE_TYPES.includes(leaveType)) {
      return NextResponse.json({ error: 'Invalid leaveType' }, { status: 400 })
    }

    const start = new Date(startDate)
    const end = new Date(endDate)
    if (isNaN(start) || isNaN(end)) {
      return NextResponse.json({ error: 'Invalid dates' }, { status: 400 })
    }
    if (end < start) {
      return NextResponse.json({ error: 'endDate must be on or after startDate' }, { status: 400 })
    }

    const request = await db.leaveRequest.create({
      data: {
        userId: user.id,
        leaveType: leaveType || 'CASUAL',
        startDate: start,
        endDate: end,
        reason: reason.trim(),
        status: 'PENDING',
      },
      include: {
        user: { select: { id: true, name: true, email: true, role: true, employeeId: true } },
      },
    })

    // Notify all admins so they can approve/reject from /admin/leave-requests
    const admins = await db.user.findMany({
      where: { role: { in: ['admin', 'sub-admin'] }, isActive: true, isDeleted: false },
      select: { id: true },
    })
    const startStr = start.toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' })
    const endStr = end.toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' })
    const dateRange = startStr === endStr ? startStr : `${startStr} – ${endStr}`
    for (const admin of admins) {
      notify({
        scope: 'user',
        recipientId: admin.id,
        organizationId: user.organizationId,
        event: 'LEAVE_APPLIED',
        context: { applicant: { name: user.name }, request: { leaveType: request.leaveType, dateRange } },
      })
    }

    return NextResponse.json({ request }, { status: 201 })
  } catch (err) {
    console.error('POST /api/leave-requests error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

export { STATUSES, LEAVE_TYPES }
