import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

// GET /api/activity — Get activity log (optional ?taskId= filter)
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const taskId = searchParams.get('taskId')

    const where = {}
    if (taskId) where.taskId = taskId

    // Role-based filtering
    if (user.role === 'bdm') {
      where.task = { assignedById: user.id }
    } else if (user.role === 'team_leader') {
      where.task = { teamLeaderId: user.id }
    } else if (user.role === 'team_member') {
      where.task = { teamLeaderId: user.id }
    }

    const activities = await prisma.activity.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, role: true } },
        task: {
          select: {
            id: true,
            category: true,
            client: { select: { clientName: true, clientShortCode: true } }
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 50
    })

    return NextResponse.json({ activities })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
