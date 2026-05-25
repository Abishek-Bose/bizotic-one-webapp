import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
// GET /api/sidebar-counts — lightweight pending counts for sidebar badges.
// Returns counts scoped to the authenticated user's role.
export async function GET() {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const counts = {}

    if (isAdmin(user)) {
      const [pendingLeave, pendingWfh, pendingProfile, pendingTasks] = await Promise.all([
        db.leaveRequest.count({ where: { status: 'PENDING' } }),
        db.wfhRequest.count({ where: { status: 'PENDING' } }),
        db.profileRequest.count({ where: { status: 'PENDING' } }),
        db.task.count({ where: { status: 'ASSIGNED' } }),
      ])
      counts.leaveRequests = pendingLeave
      counts.wfhRequests = pendingWfh
      counts.profileRequests = pendingProfile
      counts.tasks = pendingTasks
    } else {
      // Non-admin: my open tasks are anything I created OR was assigned, in
      // ASSIGNED/PROCESSING. Mirrors the /api/tasks GET scoping.
      const [myTasks, myPendingLeave] = await Promise.all([
        db.task.count({
          where: {
            status: { in: ['ASSIGNED', 'PROCESSING'] },
            OR: [
              { assignedById: user.id },
              { teamLeaderId: user.id },
            ],
          },
        }),
        db.leaveRequest.count({ where: { userId: user.id, status: 'PENDING' } }),
      ])
      counts.tasks = myTasks
      counts.leaveRequests = myPendingLeave
    }

    // Per-user response, never CDN-cacheable. 30s browser cache means a
    // fast back-button or sidebar re-mount within that window doesn't
    // re-invoke the function.
    return NextResponse.json({ counts }, {
      headers: { 'Cache-Control': 'private, max-age=30' },
    })
  } catch (err) {
    console.error('GET /api/sidebar-counts error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
