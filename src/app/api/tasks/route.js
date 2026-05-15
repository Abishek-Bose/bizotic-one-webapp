import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'
import { isAdmin } from '@/lib/roles'
import { sendTaskAssignedEmail } from '@/lib/email'
import { createNotification } from '@/lib/notifications'
import { tasksLink } from '@/lib/notificationLinks'
import { generateProformaForTask } from '@/lib/autoInvoice'
import { logMcaActivitySafe, mcaEntityTypeFor } from '@/lib/mcaActivity'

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
    // Comma-separated bundle for accounting overview/search pages (e.g. all
    // Income Tax categories at once). Takes precedence over `category`.
    const categoriesParam = searchParams.get('categories')
    const search = searchParams.get('search')
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '10', 10)

    // Base filter
    const where = {}
    const ands = []

    if (status) where.status = status
    if (clientId) where.clientId = clientId
    if (categoriesParam) {
      const cats = categoriesParam.split(',').map(s => s.trim()).filter(Boolean)
      if (cats.length) where.category = { in: cats }
    } else if (category) {
      where.category = category
    }

    // Search by client name or category — wrapped in its own OR group.
    if (search) {
      ands.push({
        OR: [
          { category: { contains: search } },
          { client: { clientName: { contains: search } } },
          { client: { clientShortCode: { contains: search } } },
        ],
      })
    }

    // Role-based filtering. Admin/sub-admin see everything. Everyone else
    // sees tasks they created (assignedById) AND tasks assigned to them
    // (teamLeaderId — the column name is historical; semantically it is the
    // assignee on the task). This lets BDM/leader/member assign tasks to
    // each other and have both sides see the work.
    if (!isAdmin(user)) {
      ands.push({
        OR: [
          { assignedById: user.id },
          { teamLeaderId: user.id },
        ],
      })
    }

    if (ands.length) where.AND = ands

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

    const {
      clientId, category, description, deadline, teamLeaderId, bdmId, assignedAt,
      // Optional MCA-form fields (only populated when category is an MCA sub-category)
      mcaForm, companyName, cin, mcaStatus, mcaSrn,
    } = await req.json()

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

    // Determine the assigner (the BDM/owner the task is logged against).
    // Admin/sub-admin can override by passing bdmId; everyone else implicitly
    // logs themselves as the assigner. Cross-role assignment between BDM /
    // team_leader / team_member is allowed — the only hard constraint is
    // that admins/sub-admins cannot be the assignee.
    let assignedById
    let assigner = null
    if (isAdmin(user)) {
      assignedById = bdmId || client.bdmId || user.id
      assigner = await prisma.user.findUnique({ where: { id: assignedById } })
      if (!assigner) {
        return NextResponse.json({ error: 'Invalid assigner user' }, { status: 400 })
      }
    } else {
      assignedById = user.id
      assigner = { id: user.id, role: user.role, name: user.name }
    }

    const leader = await prisma.user.findUnique({ where: { id: teamLeaderId } })
    if (!leader) {
      return NextResponse.json({ error: 'Invalid assignee user' }, { status: 400 })
    }
    if (leader.role === 'admin' || leader.role === 'sub-admin') {
      return NextResponse.json(
        { error: 'Tasks cannot be assigned to admin or sub-admin users' },
        { status: 400 },
      )
    }

    const mcaEntityType = mcaEntityTypeFor(category)
    const isMca = !!mcaEntityType

    const task = await prisma.task.create({
      data: {
        clientId,
        category,
        description,
        deadline: new Date(deadline),
        assignedById,
        teamLeaderId: teamLeaderId,
        assignedAt: assignedAt ? new Date(assignedAt) : new Date(),
        status: 'ASSIGNED',
        // MCA structured fields — null for non-MCA tasks.
        mcaForm: isMca ? (mcaForm || null) : null,
        companyName: isMca ? (companyName || null) : null,
        cin: isMca ? (cin || null) : null,
        mcaStatus: isMca ? (mcaStatus || 'PENDING') : null,
        mcaSrn: isMca ? (mcaSrn || null) : null,
        mcaFiledAt: isMca && mcaStatus === 'FILLED' ? new Date() : null,
      },
      include: {
        client: { select: { id: true, clientName: true, clientShortCode: true } },
        assignedBy: { select: { id: true, name: true } },
        teamLeader: { select: { id: true, name: true } }
      }
    })

    // Audit log for MCA sub-categories — fire-and-forget so a logging issue
    // can't fail the create.
    if (isMca) {
      logMcaActivitySafe({
        userId: user.id,
        action: 'CREATE',
        entityType: mcaEntityType,
        entityId: task.id,
        entityLabel: category,
        clientName: client.clientName,
        companyName: task.companyName,
        cin: task.cin,
        mcaForm: task.mcaForm,
        details: description,
      })
    }

    // Auto-generate a PROFORMA invoice if the category maps to an Item via
    // Item.taskCategory. Best-effort — invoice failure must not block task
    // creation; we already returned 201 conceptually.
    generateProformaForTask(task, user.id).catch(err => {
      console.error('autoInvoice generateProformaForTask failed:', err?.message || err)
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

    // In-app notification to assignee (skip if the creator IS the assignee)
    if (teamLeaderId !== user.id) {
      createNotification({
        userId: teamLeaderId,
        type: 'TASK_ASSIGNED',
        title: 'New Task Assigned',
        message: `${user.name} assigned you a task: ${category} for ${client.clientName}`,
        link: tasksLink(leader.role),
      })
    }

    // Notify the BDM/owner the task is logged against if admin created the task
    if (isAdmin(user) && assigner && assigner.id !== user.id) {
      createNotification({
        userId: assignedById,
        type: 'TASK_ASSIGNED',
        title: 'New Task Assigned to Your Client',
        message: `Admin assigned a task: ${category} for ${client.clientName}`,
        link: tasksLink(assigner.role),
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
  } catch (err) {
    console.error('POST /api/tasks failed:', err)
    return NextResponse.json({ error: err?.message || 'Server error' }, { status: 500 })
  }
}
