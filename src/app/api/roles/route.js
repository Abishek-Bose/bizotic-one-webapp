import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { seedRbac, userHasPermission, SYSTEM_ROLES } from '@/lib/rbac'

// GET /api/roles — list all roles with permission counts
export async function GET() {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  if (!(await userHasPermission(user, 'roles.view'))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  // Auto-seed on first hit, and re-run if a new system role has been added
  // (e.g. sub-admin migration). seedRbac is idempotent.
  const systemRoleCount = await prisma.role.count({ where: { isSystem: true, organizationId: user.organizationId } })
  if (systemRoleCount < SYSTEM_ROLES.length) await seedRbac(user.organizationId)

  const roles = await prisma.role.findMany({
    orderBy: [{ isSystem: 'desc' }, { label: 'asc' }],
    include: {
      _count: { select: { permissions: true, users: true } },
    },
  })

  return NextResponse.json({ roles })
}

// POST /api/roles — create a new custom role
export async function POST(req) {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  if (!(await userHasPermission(user, 'roles.manage'))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { label, description, permissionIds = [] } = await req.json()
  if (!label?.trim()) {
    return NextResponse.json({ error: 'Label is required' }, { status: 400 })
  }

  // Generate stable key from label
  const baseKey = label.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')
  let key = baseKey
  let suffix = 1
  while (await prisma.role.findUnique({ where: { key } })) {
    key = `${baseKey}_${suffix++}`
  }

  const role = await prisma.role.create({
    data: {
      key,
      label: label.trim(),
      description: description?.trim() || null,
      isSystem: false,
      permissions: {
        create: permissionIds.map(pid => ({ permissionId: pid })),
      },
    },
    include: { _count: { select: { permissions: true, users: true } } },
  })

  return NextResponse.json({ role }, { status: 201 })
}
