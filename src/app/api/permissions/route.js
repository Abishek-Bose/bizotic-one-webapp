import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission, seedRbac, SYSTEM_ROLES, PERMISSION_CATALOG } from '@/lib/rbac'

// GET /api/permissions — full catalog grouped by module
export async function GET() {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  if (!(await userHasPermission(user, 'roles.view'))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const [permCount, systemRoleCount] = await Promise.all([
    prisma.permission.count(),
    prisma.role.count({ where: { isSystem: true, organizationId: user.organizationId } }),
  ])
  if (permCount < PERMISSION_CATALOG.length || systemRoleCount < SYSTEM_ROLES.length) {
    await seedRbac(user.organizationId)
  }

  const permissions = await prisma.permission.findMany({
    orderBy: [{ module: 'asc' }, { label: 'asc' }],
  })

  // Group by module for the matrix UI
  const grouped = permissions.reduce((acc, p) => {
    if (!acc[p.module]) acc[p.module] = []
    acc[p.module].push(p)
    return acc
  }, {})

  return NextResponse.json({ permissions, grouped })
}
