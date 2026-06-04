import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
import { notify } from '@/lib/notify'
import { convertProformaForTask, scheduleRecurringForTask } from '@/lib/autoInvoice'

const VALID_STATUSES = ['ASSIGNED', 'PROCESSING', 'COMPLETED', 'ON_HOLD', 'REVISION']

// Valid status transitions
const ALLOWED_TRANSITIONS = {
  ASSIGNED: ['PROCESSING'],
  PROCESSING: ['COMPLETED', 'ON_HOLD', 'REVISION'],
  ON_HOLD: ['PROCESSING'],
  REVISION: ['PROCESSING'],
  COMPLETED: [] // final state
}

// PUT /api/tasks/[id]/status — Update task status. Any non-admin user can call
// this provided they are the assignee (teamLeaderId — historically named, now
// holds whichever non-admin user the task was assigned to). Admins/sub-admins
// don't execute work, so they're rejected; ownership of the task is enforced
// by the teamLeaderId === user.id check below.
export async function PUT(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    const db = forOrg(user.organizationId)

    if (isAdmin(user)) {
      return NextResponse.json(
        { error: 'Admins do not execute tasks; edit the task instead' },
        { status: 403 },
      )
    }

    const { id } = await params
    const { status } = await req.json()

    if (!status || !VALID_STATUSES.includes(status)) {
      return NextResponse.json(
        { error: `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}` },
        { status: 400 }
      )
    }

    const task = await db.task.findUnique({ where: { id } })
    if (!task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 })
    }

    if (task.teamLeaderId !== user.id) {
      return NextResponse.json({ error: 'This task is not assigned to you' }, { status: 403 })
    }

    // Check valid transition
    const allowed = ALLOWED_TRANSITIONS[task.status]
    if (!allowed || !allowed.includes(status)) {
      return NextResponse.json(
        { error: `Cannot change status from ${task.status} to ${status}` },
        { status: 400 }
      )
    }

    // Auto-set timestamps
    const timestamps = {}
    if (status === 'PROCESSING' && !task.startedAt) {
      timestamps.startedAt = new Date()
    }
    if (status === 'COMPLETED') {
      timestamps.completedAt = new Date()
    }

    const updated = await db.task.update({
      where: { id },
      data: { status, ...timestamps },
      include: {
        client: { select: { id: true, clientName: true, clientShortCode: true } },
        assignedBy: { select: { id: true, name: true } },
        teamLeader: { select: { id: true, name: true } }
      }
    })

    // Log activity
    await db.activity.create({
      data: {
        taskId: id,
        userId: user.id,
        action: 'STATUS_CHANGED',
        details: `Status changed from ${task.status} to ${status}`
      }
    })

    // Auto-convert the task's PROFORMA to a SALE_INVOICE when the work is done,
    // then — if the service item opts into recurring auto-billing — start a
    // schedule keyed off that invoice. Both best-effort: the status transition
    // succeeds regardless.
    if (status === 'COMPLETED') {
      convertProformaForTask(updated, user.id)
        .then(autoInvoice => {
          if (autoInvoice) {
            scheduleRecurringForTask(updated, autoInvoice).catch(err => {
              console.error('Auto-billing schedule failed for task', id, err?.message || err)
            })
          }
        })
        .catch(err => {
          console.error('Auto-billing on completion failed for task', id, err?.message || err)
        })
    }

    // Notify the task creator (BDM/leader/member) via the unified dispatcher
    // — channels resolved from their notification preferences.
    notify({
      scope: 'user',
      recipientId: task.assignedById,
      organizationId: user.organizationId,
      event: 'TASK_STATUS_CHANGED',
      context: {
        task: {
          clientName: updated.client?.clientName || '',
          category: updated.category || task.category,
          description: updated.description || task.description,
          deadline: updated.deadline || task.deadline,
          teamLeader: updated.teamLeader?.name || '',
        },
        oldStatus: task.status,
        newStatus: status,
      },
    })

    return NextResponse.json({ task: updated })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
