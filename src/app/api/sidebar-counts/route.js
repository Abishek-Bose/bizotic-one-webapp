import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
// GET /api/sidebar-counts — lightweight pending counts for sidebar badges.
// Returns counts scoped to the authenticated user's role.
export async function GET() {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const counts = {}

    if (isAdmin(user)) {
      const [pendingLeave, pendingWfh, pendingProfile, pendingTasks] = await Promise.all([
        prisma.leaveRequest.count({ where: { status: 'PENDING' } }),
        prisma.wfhRequest.count({ where: { status: 'PENDING' } }),
        prisma.profileRequest.count({ where: { status: 'PENDING' } }),
        prisma.task.count({ where: { status: 'ASSIGNED' } }),
      ])
      counts.leaveRequests = pendingLeave
      counts.wfhRequests = pendingWfh
      counts.profileRequests = pendingProfile
      counts.tasks = pendingTasks
    } else if (user.role === 'bdm') {
      const [myTasks, myPendingLeave] = await Promise.all([
        prisma.task.count({ where: { assignedById: user.id, status: { in: ['ASSIGNED', 'PROCESSING'] } } }),
        prisma.leaveRequest.count({ where: { userId: user.id, status: 'PENDING' } }),
      ])
      counts.tasks = myTasks
      counts.leaveRequests = myPendingLeave
    } else if (user.role === 'team_leader') {
      const [myTasks, myPendingLeave] = await Promise.all([
        prisma.task.count({ where: { teamLeaderId: user.id, status: { in: ['ASSIGNED', 'PROCESSING'] } } }),
        prisma.leaveRequest.count({ where: { userId: user.id, status: 'PENDING' } }),
      ])
      counts.tasks = myTasks
      counts.leaveRequests = myPendingLeave
    } else {
      const [myTasks] = await Promise.all([
        prisma.task.count({ where: { teamLeaderId: user.id, status: { in: ['ASSIGNED', 'PROCESSING'] } } }),
      ])
      counts.tasks = myTasks
    }

    return NextResponse.json({ counts })
  } catch (err) {
    console.error('GET /api/sidebar-counts error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
