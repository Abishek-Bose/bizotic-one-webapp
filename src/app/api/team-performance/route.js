import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
// GET /api/team-performance — Per-team performance aggregation (admin only)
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

    const allTeams = await db.team.findMany({
      include: {
        members: { select: { id: true, name: true, profilePicture: true, role: true } },
        leader: { select: { id: true, name: true, profilePicture: true, role: true } },
      },
    })

    const teams = await Promise.all(
      allTeams.map(async (team) => {
        const memberIds = team.members.map((m) => m.id)
        const memberCount = memberIds.length

        // Count completed tasks by team members
        const completedTasks = await db.task.count({
          where: { assigneeId: { in: memberIds }, status: 'COMPLETED' },
        })

        // Calculate average completion time (completedAt - createdAt in days)
        const completedTaskRecords = await db.task.findMany({
          where: { assigneeId: { in: memberIds }, status: 'COMPLETED', completedAt: { not: null } },
          select: { createdAt: true, completedAt: true },
        })

        let avgCompletionDays = 0
        if (completedTaskRecords.length > 0) {
          const totalDays = completedTaskRecords.reduce((sum, t) => {
            const diffMs = new Date(t.completedAt) - new Date(t.createdAt)
            return sum + diffMs / (1000 * 60 * 60 * 24)
          }, 0)
          avgCompletionDays = Math.round((totalDays / completedTaskRecords.length) * 10) / 10
        }

        // Performance score: based on tasks per member and completion speed
        // Higher tasks per member = better, lower avg completion days = better
        const tasksPerMember = memberCount > 0 ? completedTasks / memberCount : 0
        const speedScore = avgCompletionDays > 0 ? Math.min((7 / avgCompletionDays) * 100, 100) : 0
        const volumeScore = Math.min(tasksPerMember * 10, 100)
        const performanceScore = Math.round(volumeScore * 0.6 + speedScore * 0.4)

        return {
          id: team.id,
          name: team.name,
          leader: team.leader,
          memberCount,
          members: team.members,
          completedTasks,
          avgCompletionDays,
          performanceScore,
        }
      })
    )

    return NextResponse.json({ teams })
  } catch (err) {
    console.error('Team performance GET error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
