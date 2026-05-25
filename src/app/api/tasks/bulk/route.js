import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'
import { isAdmin } from '@/lib/roles'

const TASK_STATUSES = ['ASSIGNED', 'PROCESSING', 'COMPLETED', 'ON_HOLD', 'REVISION']
const MAX_BATCH = 500

// POST /api/tasks/bulk  { ids: string[], action: 'status'|'reassign'|'delete', value? }
// Org-scoped (forOrg). Only rows in the caller's org are touched — foreign ids
// are silently excluded. Reuses the single-row RBAC gates and delete cascade.
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

    const { ids, action, value } = await req.json().catch(() => ({}))
    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: 'ids are required' }, { status: 400 })
    }
    if (ids.length > MAX_BATCH) {
      return NextResponse.json({ error: `Too many rows (max ${MAX_BATCH})` }, { status: 400 })
    }

    const db = forOrg(user.organizationId)

    // Scope to the caller's org + (for non-admins) tasks they own/were assigned.
    const where = { id: { in: ids } }
    if (!isAdmin(user)) {
      where.OR = [{ assignedById: user.id }, { teamLeaderId: user.id }]
    }

    if (action === 'status') {
      if (!(await userHasPermission(user, 'tasks.edit'))) {
        return NextResponse.json({ error: 'Forbidden', code: 'PERM' }, { status: 403 })
      }
      if (!TASK_STATUSES.includes(value)) {
        return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
      }
      const res = await db.task.updateMany({ where, data: { status: value } })
      return NextResponse.json({ updated: res.count })
    }

    if (action === 'reassign') {
      if (!(await userHasPermission(user, 'tasks.edit'))) {
        return NextResponse.json({ error: 'Forbidden', code: 'PERM' }, { status: 403 })
      }
      if (!value) return NextResponse.json({ error: 'value (assignee id) required' }, { status: 400 })
      const assignee = await db.user.findUnique({ where: { id: value }, select: { id: true } })
      if (!assignee) return NextResponse.json({ error: 'Invalid assignee' }, { status: 400 })
      const res = await db.task.updateMany({ where, data: { teamLeaderId: value } })
      return NextResponse.json({ updated: res.count })
    }

    if (action === 'delete') {
      if (!(await userHasPermission(user, 'tasks.delete'))) {
        return NextResponse.json({ error: 'Forbidden', code: 'PERM' }, { status: 403 })
      }
      // Resolve the actual in-scope ids first, then cascade like the single delete.
      const targets = await db.task.findMany({ where, select: { id: true } })
      const targetIds = targets.map((t) => t.id)
      if (targetIds.length === 0) return NextResponse.json({ deleted: 0 })
      await db.$transaction([
        db.file.deleteMany({ where: { taskId: { in: targetIds } } }),
        db.billing.deleteMany({ where: { taskId: { in: targetIds } } }),
        db.invoice.updateMany({ where: { taskId: { in: targetIds } }, data: { taskId: null } }),
        db.activity.deleteMany({ where: { taskId: { in: targetIds } } }),
        db.task.deleteMany({ where: { id: { in: targetIds } } }),
      ])
      return NextResponse.json({ deleted: targetIds.length })
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
  } catch (err) {
    console.error('POST /api/tasks/bulk failed:', err)
    return NextResponse.json({ error: err?.message || 'Server error' }, { status: 500 })
  }
}
