import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'
// PUT /api/attendance/[id] — Edit attendance records (gated by attendance.edit)
export async function PUT(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!(await userHasPermission(user, 'attendance.edit'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params
    const body = await req.json()

    const existing = await db.attendance.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Attendance record not found' }, { status: 404 })
    }

    const data = {}

    if (body.checkIn !== undefined) {
      data.checkIn = body.checkIn ? new Date(body.checkIn) : null
    }

    if (body.checkOut !== undefined) {
      data.checkOut = body.checkOut ? new Date(body.checkOut) : null
    }

    if (body.status !== undefined) {
      data.status = body.status
    }

    if (body.notes !== undefined) {
      data.notes = body.notes || null
    }

    // Recalculate totalHours if both checkIn and checkOut are available
    const checkIn = data.checkIn !== undefined ? data.checkIn : existing.checkIn
    const checkOut = data.checkOut !== undefined ? data.checkOut : existing.checkOut

    if (checkIn && checkOut) {
      data.totalHours = Math.round(((new Date(checkOut) - new Date(checkIn)) / 3600000) * 100) / 100

      // Auto-determine status if not explicitly set
      if (body.status === undefined) {
        data.status = data.totalHours < 4 ? 'HALF_DAY' : 'PRESENT'
      }
    }

    const updated = await db.attendance.update({
      where: { id },
      data,
      include: { user: { select: { id: true, name: true, role: true } } },
    })

    return NextResponse.json({ attendance: updated })
  } catch (err) {
    console.error('Attendance edit error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
