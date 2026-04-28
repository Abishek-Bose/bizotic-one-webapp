import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'
import { isAdmin } from '@/lib/roles'
import { sendTaskAssignedEmail } from '@/lib/email'
import { createNotification } from '@/lib/notifications'

// GET /api/tasks â€” List tasks (filtered by role)
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    if (!(await userHasPermission(user, 'tasks.view'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status')
    const clientId = searchParams.get('clientId')
    const category = searchParams.get('category')
    const search = searchParams.get('search')
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '10', 10)

    // Base filter
    const where = {}

    if (status) where.status = status
    if (clientId) where.clientId = clientId
    if (category) where.category = category

    // Search by client name or category
    if (search) {
      where.OR = [
        { category: { contains: search } },
        { client: { clientName: { contains: search } } },
        { client: { clientShortCode: { contains: search } } },
      ]
    }

    // Role-based filtering
    switch (user.role) {
      case 'admin':
      case 'sub-admin':
        // Admin / Sub-admin see all tasks
        break
      case 'bdm':
        where.assignedById = user.id
        break
      case 'team_leader':
        where.teamLeaderId = user.id
        break
      case 'team_member':
        where.teamLeaderId = user.id // members see their leader's tasks
        break
      default:
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const [tasks, total] = await Promise.all([
      prisma.task.findMany({
        where,
        include: {
          client: { select: { id: true, clientName: true, clientShortCode: true } },
          assignedBy: { select: { id: true, name: true } },
          teamLeader: { select: { id: true, name: true } },
          _count: { select: { files: true, invoices: true } }
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.task.count({ where })
    ])

    return NextResponse.json({ tasks, total, page, limit, totalPages: Math.ceil(total / limit) })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// POST /api/tasks â€” Create & assign task (Admin or BDM)
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!(await userHasPermission(user, 'tasks.create'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { clientId, category, description, deadline, teamLeaderId, bdmId } = await req.json()

    if (!clientId || !category || !description || !deadline || !teamLeaderId) {
      return NextResponse.json(
        { error: 'clientId, category, description, deadline, and teamLeaderId are required' },
        { status: 400 }
      )
    }

    // Verify client exists
    const client = await prisma.client.findUnique({ where: { id: clientId } })
    if (!client) {
      return NextResponse.json({ error: 'Client not found' }, { status: 404 })
    }

    // Determine the BDM (assignedBy) for this task
    let assignedById
    if (isAdmin(user)) {
      // Admin must specify a BDM, or we use the client's default BDM
      assignedById = bdmId || client.bdmId
      // Verify the BDM exists and has the right role
      const bdm = await prisma.user.findUnique({ where: { id: assignedById } })
      if (!bdm || bdm.role !== 'bdm') {
        return NextResponse.json({ error: 'Invalid BDM user' }, { status: 400 })
      }
    } else {
      // BDM can only create tasks for their own clients
      if (client.bdmId !== user.id) {
        return NextResponse.json({ error: 'Client does not belong to you' }, { status: 403 })
      }
      assignedById = user.id
    }

    // Verify team leader exists and has the right role
    const leader = await prisma.user.findUnique({ where: { id: teamLeaderId } })
    if (!leader || leader.role !== 'team_leader') {
      return NextResponse.json({ error: 'Invalid team leader' }, { status: 400 })
    }

    const task = await prisma.task.create({
      data: {
        clientId,
        category,
        description,
        deadline: new Date(deadline),
        assignedById,
        teamLeaderId: teamLeaderId,
        status: 'ASSIGNED'
      },
      include: {
        client: { select: { id: true, clientName: true, clientShortCode: true } },
        assignedBy: { select: { id: true, name: true } },
        teamLeader: { select: { id: true, name: true } }
      }
    })

    // Log activity
    await prisma.activity.create({
      data: {
        taskId: task.id,
        userId: user.id,
        action: 'TASK_CREATED',
        details: `Task created for ${client.clientName} â€” ${category}, assigned to ${leader.name}`
      }
    })

    // In-app notification to team leader (skip if the creator IS the leader)
    if (teamLeaderId !== user.id) {
      createNotification({
        userId: teamLeaderId,
        type: 'TASK_ASSIGNED',
        title: 'New Task Assigned',
        message: `${user.name} assigned you a task: ${category} for ${client.clientName}`,
        link: '/leader/tasks',
      })
    }

    // Notify BDM if admin created the task
    if (isAdmin(user)) {
      createNotification({
        userId: assignedById,
        type: 'TASK_ASSIGNED',
        title: 'New Task Assigned to Your Client',
        message: `Admin assigned a task: ${category} for ${client.clientName}`,
        link: '/bdm/tasks',
      })
    }

    // Send email notification to team leader (non-blocking)
    sendTaskAssignedEmail({
      leaderEmail: leader.email,
      leaderName: leader.name,
      task: {
        clientName: client.clientName,
        category,
        description,
        deadline,
        assignedBy: user.name,
      }
    }).catch(() => {})

    return NextResponse.json({ task }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
