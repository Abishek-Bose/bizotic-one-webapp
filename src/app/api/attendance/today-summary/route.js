import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
// GET /api/attendance/today-summary
// Admin-only KPI snapshot for the attendance page header tiles.
//   totalEmployees  — active, non-deleted users
//   presentToday    — attendances with status PRESENT for today
//   absentToday     — totalEmployees - presentToday - halfDayToday - onLeaveToday
//   onLeaveToday    — users with an APPROVED LeaveRequest covering today
//   lateToday       — attendances flagged isLate today
export async function GET() {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    const [totalEmployees, todays, onLeaveCount] = await Promise.all([
      prisma.user.count({ where: { isActive: true, isDeleted: false } }),
      prisma.attendance.findMany({
        where: { date: { gte: today, lt: tomorrow } },
        select: { status: true, isLate: true, userId: true },
      }),
      prisma.leaveRequest.count({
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
