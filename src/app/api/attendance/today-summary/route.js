import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'
// GET /api/attendance/today-summary
// KPI snapshot for the attendance page header tiles. Gated by
// attendance.view_all so admins can grant it to other roles.
export async function GET() {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!(await userHasPermission(user, 'attendance.view_all'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    const [totalEmployees, todays, onLeaveCount] = await Promise.all([
      db.user.count({ where: { isActive: true, isDeleted: false } }),
      db.attendance.findMany({
        where: { date: { gte: today, lt: tomorrow } },
        select: { status: true, isLate: true, userId: true },
      }),
      db.leaveRequest.count({
        where: {
          status: 'APPROVED',
          startDate: { lte: today },
          endDate: { gte: today },
        },
      }),
    ])

    const presentToday = todays.filter(r => r.status === 'PRESENT').length
    const halfDayToday = todays.filter(r => r.status === 'HALF_DAY').length
    const lateToday = todays.filter(r => r.isLate).length
    // A user is "absent today" if they're active, not on leave, and either have
    // no row or have an ABSENT row. We can't enumerate missing rows directly,
    // so we derive it: total - (present + half-day + on leave).
    const absentToday = Math.max(0, totalEmployees - presentToday - halfDayToday - onLeaveCount)

    const rate = (n) => totalEmployees === 0 ? 0 : Math.round((n / totalEmployees) * 100)

    return NextResponse.json({
      totalEmployees,
      presentToday,
      absentToday,
      onLeaveToday: onLeaveCount,
      halfDayToday,
      lateToday,
      rates: {
        present: rate(presentToday),
        absent: rate(absentToday),
        onLeave: rate(onLeaveCount),
        late: rate(lateToday),
      },
    })
  } catch (err) {
    console.error('GET /api/attendance/today-summary error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
