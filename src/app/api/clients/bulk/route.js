import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'

const MAX_BATCH = 500

// POST /api/clients/bulk  { ids, action: 'reassign'|'delete', value? }
// Org-scoped via forOrg; mirrors the single-row RBAC gates and the
// "can't delete a client that still has tasks" rule.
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
    const where = { id: { in: ids } }

    if (action === 'reassign') {
      if (!(await userHasPermission(user, 'clients.edit'))) {
        return NextResponse.json({ error: 'Forbidden', code: 'PERM' }, { status: 403 })
      }
      if (!value) return NextResponse.json({ error: 'value (BDM id) required' }, { status: 400 })
      const bdm = await db.user.findUnique({ where: { id: value }, select: { id: true } })
      if (!bdm) return NextResponse.json({ error: 'Invalid BDM' }, { status: 400 })
      const res = await db.client.updateMany({ where, data: { bdmId: value } })
      return NextResponse.json({ updated: res.count })
    }

    if (action === 'delete') {
      if (!(await userHasPermission(user, 'clients.delete'))) {
        return NextResponse.json({ error: 'Forbidden', code: 'PERM' }, { status: 403 })
      }
      // Only delete clients with no tasks (matches single-delete rule).
      const inScope = await db.client.findMany({ where, select: { id: true } })
      const scopeIds = inScope.map((c) => c.id)
      if (scopeIds.length === 0) return NextResponse.json({ deleted: 0, skipped: 0 })
      const withTasks = await db.task.groupBy({ by: ['clientId'], where: { clientId: { in: scopeIds } }, _count: true })
      const blocked = new Set(withTasks.map((t) => t.clientId))
      const deletable = scopeIds.filter((id) => !blocked.has(id))
      if (deletable.length > 0) {
        await db.client.deleteMany({ where: { id: { in: deletable } } })
      }
      return NextResponse.json({ deleted: deletable.length, skipped: scopeIds.length - deletable.length })
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
  } catch (err) {
    console.error('POST /api/clients/bulk failed:', err)
    return NextResponse.json({ error: err?.message || 'Server error' }, { status: 500 })
  }
}
