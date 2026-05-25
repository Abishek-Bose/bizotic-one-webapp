import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'
import { isAdmin } from '@/lib/roles'
import { rowsToXlsxBuffer, xlsxResponse } from '@/lib/excel'

// GET /api/tasks/export?status=&category=&search= — export ALL tasks matching
// the active filters (not just the current page), org-scoped. Mirrors the
// where-builder of the tasks list GET.
export async function GET(req) {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  if (!(await userHasPermission(user, 'tasks.view'))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const db = forOrg(user.organizationId)

  const { searchParams } = new URL(req.url)
  const status = searchParams.get('status')
  const clientId = searchParams.get('clientId')
  const category = searchParams.get('category')
  const categoriesParam = searchParams.get('categories')
  const search = searchParams.get('search')

  const where = {}
  const ands = []
  if (status) where.status = status
  if (clientId) where.clientId = clientId
  if (categoriesParam) {
    const cats = categoriesParam.split(',').map((s) => s.trim()).filter(Boolean)
    if (cats.length) where.category = { in: cats }
  } else if (category) {
    where.category = category
  }
  if (search) {
    ands.push({
      OR: [
        { category: { contains: search } },
        { client: { clientName: { contains: search } } },
        { client: { clientShortCode: { contains: search } } },
      ],
    })
  }
  if (!isAdmin(user)) {
    ands.push({ OR: [{ assignedById: user.id }, { teamLeaderId: user.id }] })
  }
  if (ands.length) where.AND = ands

  const tasks = await db.task.findMany({
    where,
    include: {
      client: { select: { clientName: true, clientShortCode: true } },
      assignedBy: { select: { name: true } },
      teamLeader: { select: { name: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 10000,
  })

  const rows = tasks.map((t) => ({
    'Category': t.category,
    'Client': t.client?.clientName || '',
    'Code': t.client?.clientShortCode || '',
    'Description': t.description || '',
    'Status': t.status,
    'Deadline': t.deadline ? new Date(t.deadline).toISOString().slice(0, 10) : '',
    'Assigned By': t.assignedBy?.name || '',
    'Assignee': t.teamLeader?.name || '',
  }))

  const buffer = rowsToXlsxBuffer(rows, 'Tasks')
  return xlsxResponse(buffer, `tasks-${new Date().toISOString().slice(0, 10)}.xlsx`)
}
