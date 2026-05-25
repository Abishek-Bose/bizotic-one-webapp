import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'
import { isAdmin } from '@/lib/roles'
import { logMcaActivitySafe, mcaEntityTypeFor } from '@/lib/mcaActivity'

// GET /api/tasks/[id] â€” Get single task with files
export async function GET(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params

    const task = await db.task.findUnique({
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

    // Permission gate, then ownership scoping. Admin/sub-admin see every task.
    // Everyone else sees a task they created (assignedById) or that was
    // assigned to them (teamLeaderId — semantically the assignee).
    if (!(await userHasPermission(user, 'tasks.view'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const ownsTask =
      isAdmin(user) ||
      task.assignedById === user.id ||
      task.teamLeaderId === user.id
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
    const db = forOrg(user.organizationId)

    const { id } = await params
    const body = await req.json()

    const existing = await db.task.findUnique({ where: { id } })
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
      const leader = await db.user.findUnique({ where: { id: body.teamLeaderId } })
      if (!leader) {
        return NextResponse.json({ error: 'Invalid assignee user' }, { status: 400 })
      }
    }

    // If admin is changing the assigner, verify the user exists
    if (body.bdmId && isAdmin(user)) {
      const bdm = await db.user.findUnique({ where: { id: body.bdmId } })
      if (!bdm) {
        return NextResponse.json({ error: 'Invalid assigner user' }, { status: 400 })
      }
    }

    // MCA category transitions stamp `mcaFiledAt` when status flips to FILLED
    // and clear it on transitions back to PENDING.
    const mcaStatusChange =
      body.mcaStatus !== undefined && body.mcaStatus !== existing.mcaStatus
    const mcaFiledAtPatch = mcaStatusChange
      ? { mcaFiledAt: body.mcaStatus === 'FILLED' ? new Date() : null }
      : {}

    const task = await db.task.update({
      where: { id },
      data: {
        ...(body.category && { category: body.category }),
        ...(body.description && { description: body.description }),
        ...(body.deadline && { deadline: new Date(body.deadline) }),
        ...(body.teamLeaderId && { teamLeaderId: body.teamLeaderId }),
        ...(body.bdmId && isAdmin(user) && { assignedById: body.bdmId }),
        ...(body.assignedAt !== undefined && { assignedAt: body.assignedAt ? new Date(body.assignedAt) : null }),
        // MCA structured fields — only patched when present in the body so
        // a normal task edit can't accidentally wipe them.
        ...(body.mcaForm !== undefined && { mcaForm: body.mcaForm || null }),
        ...(body.companyName !== undefined && { companyName: body.companyName || null }),
        ...(body.cin !== undefined && { cin: body.cin || null }),
        ...(body.mcaStatus !== undefined && { mcaStatus: body.mcaStatus || null }),
        ...(body.mcaSrn !== undefined && { mcaSrn: body.mcaSrn || null }),
        ...mcaFiledAtPatch,
      },
      include: {
        client: { select: { id: true, clientName: true, clientShortCode: true } },
        assignedBy: { select: { id: true, name: true } },
        teamLeader: { select: { id: true, name: true } }
      }
    })

    // Audit log for MCA sub-categories. Use the post-update category so a
    // recategorise to a non-MCA value still logs as the MCA module the
    // user just moved away from.
    const mcaEntityType = mcaEntityTypeFor(existing.category) || mcaEntityTypeFor(task.category)
    if (mcaEntityType) {
      logMcaActivitySafe({
        userId: user.id,
        action: 'UPDATE',
        entityType: mcaEntityType,
        entityId: task.id,
        entityLabel: task.category,
        clientName: task.client?.clientName,
        companyName: task.companyName,
        cin: task.cin,
        mcaForm: task.mcaForm,
        details: mcaStatusChange ? `Status: ${existing.mcaStatus || '—'} → ${task.mcaStatus || '—'}` : null,
      })
    }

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
    const db = forOrg(user.organizationId)

    const { id } = await params
    const existing = await db.task.findUnique({
      where: { id },
      include: { client: { select: { clientName: true } } },
    })
    if (!existing) return NextResponse.json({ error: 'Task not found' }, { status: 404 })

    await db.$transaction([
      db.file.deleteMany({ where: { taskId: id } }),
      db.billing.deleteMany({ where: { taskId: id } }),
      db.invoice.updateMany({ where: { taskId: id }, data: { taskId: null } }),
      db.activity.deleteMany({ where: { taskId: id } }),
      db.task.delete({ where: { id } }),
    ])

    // Audit log for MCA sub-categories. Captures denormalised fields so the
    // log row remains meaningful after the source task is gone.
    const mcaEntityType = mcaEntityTypeFor(existing.category)
    if (mcaEntityType) {
      logMcaActivitySafe({
        userId: user.id,
        action: 'DELETE',
        entityType: mcaEntityType,
        entityId: existing.id,
        entityLabel: existing.category,
        clientName: existing.client?.clientName,
        companyName: existing.companyName,
        cin: existing.cin,
        mcaForm: existing.mcaForm,
        details: existing.description,
      })
    }

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('DELETE /api/tasks/[id] failed:', err)
    return NextResponse.json({ error: err?.message || 'Server error' }, { status: 500 })
  }
}
