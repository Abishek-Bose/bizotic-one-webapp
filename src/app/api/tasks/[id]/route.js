import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'
import { isAdmin } from '@/lib/roles'
// GET /api/tasks/[id] â€” Get single task with files
export async function GET(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    const { id } = await params

    const task = await prisma.task.findUnique({
      where: { id },
      include: {
        client: { select: { id: true, clientName: true, clientShortCode: true } },
        assignedBy: { select: { id: true, name: true, email: true } },
        teamLeader: { select: { id: true, name: true, email: true } },
        files: {
          include: { uploader: { select: { id: true, name: true } } },
          orderBy: { createdAt: 'desc' }
        },
        invoices: true
      }
    })

    if (!task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 })
    }

    // Permission gate (admin grants tasks.view via Roles & Permissions UI),
    // followed by ownership scoping so a BDM/leader/member only sees their
    // own tasks even with the permission.
    if (!(await userHasPermission(user, 'tasks.view'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const ownsTask =
      isAdmin(user) ||
      (user.role === 'bdm' && task.assignedById === user.id) ||
      (user.role === 'team_leader' && task.teamLeaderId === user.id) ||
      (user.role === 'team_member' && task.teamLeaderId === user.id)
    if (!ownsTask) {
      return NextResponse.json({ error: 'This task is not assigned to you' }, { status: 403 })
    }

    return NextResponse.json({ task })
  } catch (err) {
    console.error('Tasks [id] handler failed:', err)
    return NextResponse.json({ error: err?.message || 'Server error' }, { status: 500 })
  }
}

// PUT /api/tasks/[id] â€” Edit task details (Admin or BDM)
export async function PUT(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!(await userHasPermission(user, 'tasks.edit'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { id } = await params
    const body = await req.json()

    const existing = await prisma.task.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 })
    }

    // BDM can only edit their own tasks
    if (user.role === 'bdm' && existing.assignedById !== user.id) {
      return NextResponse.json({ error: 'This task does not belong to you' }, { status: 403 })
    }

    // Block editing completed tasks
    if (existing.status === 'COMPLETED') {
      return NextResponse.json({ error: 'Cannot edit a completed task' }, { status: 400 })
    }

    // If changing the assignee, verify the user exists
    if (body.teamLeaderId) {
      const leader = await prisma.user.findUnique({ where: { id: body.teamLeaderId } })
      if (!leader) {
        return NextResponse.json({ error: 'Invalid assignee user' }, { status: 400 })
      }
    }

    // If admin is changing the assigner, verify the user exists
    if (body.bdmId && isAdmin(user)) {
      const bdm = await prisma.user.findUnique({ where: { id: body.bdmId } })
      if (!bdm) {
        return NextResponse.json({ error: 'Invalid assigner user' }, { status: 400 })
      }
    }

    const task = await prisma.task.update({
      where: { id },
      data: {
        ...(body.category && { category: body.category }),
        ...(body.description && { description: body.description }),
        ...(body.deadline && { deadline: new Date(body.deadline) }),
        ...(body.teamLeaderId && { teamLeaderId: body.teamLeaderId }),
        ...(body.bdmId && isAdmin(user) && { assignedById: body.bdmId }),
        ...(body.assignedAt !== undefined && { assignedAt: body.assignedAt ? new Date(body.assignedAt) : null }),
      },
      include: {
        client: { select: { id: true, clientName: true, clientShortCode: true } },
        assignedBy: { select: { id: true, name: true } },
        teamLeader: { select: { id: true, name: true } }
      }
    })

    return NextResponse.json({ task })
  } catch (err) {
    console.error('Tasks [id] handler failed:', err)
    return NextResponse.json({ error: err?.message || 'Server error' }, { status: 500 })
  }
}

// DELETE /api/tasks/[id] — Delete a task (admin only by default RBAC)
export async function DELETE(_req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

    if (!(await userHasPermission(user, 'tasks.delete'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { id } = await params
    const existing = await prisma.task.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Task not found' }, { status: 404 })

    await prisma.activity.deleteMany({ where: { taskId: id } })
    await prisma.task.delete({ where: { id } })

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('DELETE /api/tasks/[id] failed:', err)
    return NextResponse.json({ error: err?.message || 'Server error' }, { status: 500 })
  }
}
