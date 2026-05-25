import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
// GET /api/user-activity-report — Per-user activity aggregation (admin only)
export async function GET() {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    if (!isAdmin(user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const activeUsers = await db.user.findMany({
      where: { isDeleted: false },
      select: { id: true, name: true, email: true, role: true, profilePicture: true },
    })

    let totalTasksCompleted = 0
    let totalAttendanceDays = 0
    let totalTimeLogged = 0
    let totalProductivityScore = 0

    const users = await Promise.all(
      activeUsers.map(async (u) => {
        // Count completed tasks
        const tasksCompleted = await db.task.count({
          where: { assigneeId: u.id, status: 'COMPLETED' },
        })

        // Count attendance records
        const attendanceDays = await db.attendance.count({
          where: { userId: u.id },
        })

        // Sum time logged hours
        const timeLogs = await db.timeLog.aggregate({
          where: { userId: u.id },
          _sum: { hours: true },
        })
        const timeLoggedHours = timeLogs._sum.hours || 0

        // Calculate on-time rate: tasks completed before deadline
        const completedTasks = await db.task.findMany({
          where: { assigneeId: u.id, status: 'COMPLETED' },
          select: { completedAt: true, deadline: true },
        })
        const onTimeTasks = completedTasks.filter(
          (t) => t.completedAt && t.deadline && new Date(t.completedAt) <= new Date(t.deadline)
        ).length
        const onTimeRate = completedTasks.length > 0 ? (onTimeTasks / completedTasks.length) * 100 : 0

        // Productivity score: weighted average (tasks 40%, attendance 30%, on-time 30%)
        // Normalize: tasks capped at 100 (e.g. 50 tasks = 100), attendance capped at 100 (e.g. 30 days = 100)
        const taskScore = Math.min((tasksCompleted / 50) * 100, 100)
        const attendanceScore = Math.min((attendanceDays / 30) * 100, 100)
        const productivityScore = Math.round(
          taskScore * 0.4 + attendanceScore * 0.3 + onTimeRate * 0.3
        )

        totalTasksCompleted += tasksCompleted
        totalAttendanceDays += attendanceDays
        totalTimeLogged += timeLoggedHours
        totalProductivityScore += productivityScore

        return {
          ...u,
          tasksCompleted,
          attendanceDays,
          timeLoggedHours,
          onTimeRate: Math.round(onTimeRate),
          productivityScore,
        }
      })
    )

    return NextResponse.json({
      users,
      totals: {
        totalUsers: activeUsers.length,
        totalTasksCompleted,
        totalAttendanceDays,
        totalTimeLogged,
        avgProductivityScore: activeUsers.length > 0 ? Math.round(totalProductivityScore / activeUsers.length) : 0,
      },
    })
  } catch (err) {
    console.error('User activity report GET error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
