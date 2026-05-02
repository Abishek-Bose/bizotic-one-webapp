import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'

// POST /api/wfh-requests/grant-all
// Body: { startDate, endDate, reason?, userIds? }
// Creates one APPROVED WfhRequest per target user for the given range. Skips
// any user who already has an APPROVED or PENDING request whose dates overlap
// the requested window.
//
// Targeting:
//  - If userIds is omitted or empty, all active employees are targeted
//    (office-wide WFH day — closure, monsoon, power outage, etc.)
//  - If userIds is a non-empty array, only those active employees are
//    targeted. Lets admin grant WFH to a single person or any subset
//    without each employee having to file the request themselves.
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const body = await req.json().catch(() => ({}))
    const { startDate, endDate, userIds } = body
    if (!startDate || !endDate) {
      return NextResponse.json({ error: 'startDate and endDate are required' }, { status: 400 })
    }
    const start = new Date(startDate)
    const end = new Date(endDate)
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      return NextResponse.json({ error: 'Invalid date format' }, { status: 400 })
    }
    if (end < start) {
      return NextResponse.json({ error: 'endDate cannot be before startDate' }, { status: 400 })
    }
    const reason = (body.reason && String(body.reason).trim()) || 'Office-wide WFH'

    const targetIds = Array.isArray(userIds) ? userIds.filter(id => typeof id === 'string' && id) : []
    const userWhere = { isActive: true, isDeleted: false }
    if (targetIds.length > 0) userWhere.id = { in: targetIds }

    const users = await prisma.user.findMany({
      where: userWhere,
      select: { id: true, name: true, employeeId: true },
    })
    if (users.length === 0) {
      return NextResponse.json(
        { error: targetIds.length > 0 ? 'None of the selected users are active' : 'No active users found' },
        { status: 400 },
      )
    }

    // Find existing PENDING/APPROVED requests that overlap [start, end] for any
    // of these users — overlap = existing.startDate <= end AND existing.endDate >= start.
    const conflicts = await prisma.wfhRequest.findMany({
      where: {
        userId: { in: users.map(u => u.id) },
        status: { in: ['PENDING', 'APPROVED'] },
        startDate: { lte: end },
        endDate: { gte: start },
      },
      select: { userId: true, status: true },
    })
    const skipIds = new Set(conflicts.map(c => c.userId))

    const toCreate = users.filter(u => !skipIds.has(u.id))
    if (toCreate.length === 0) {
      return NextResponse.json({
        created: 0,
        skipped: users.length,
        skippedDetails: conflicts,
        reason: 'all users already have an overlapping request',
      })
    }

    // Bulk-create with reviewer set to the admin who clicked the button.
    const result = await prisma.wfhRequest.createMany({
      data: toCreate.map(u => ({
        userId: u.id,
        startDate: start,
        endDate: end,
        reason,
        status: 'APPROVED',
        reviewedById: user.id,
        reviewedAt: new Date(),
        reviewNotes: 'Granted via office-wide WFH bulk action',
      })),
    })

    return NextResponse.json({
      created: result.count,
      skipped: users.length - toCreate.length,
      reason,
      startDate: start.toISOString(),
      endDate: end.toISOString(),
    })
  } catch (err) {
    console.error('POST /api/wfh-requests/grant-all error:', err)
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 })
  }
}
