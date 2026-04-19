import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'

// GET /api/roles/[id] — single role with full permissions
export async function GET(_req, { params }) {
  const { id } = await params
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  if (!(await userHasPermission(user, 'roles.view'))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const role = await prisma.role.findUnique({
    where: { id },
    include: {
      permissions: { include: { permission: true } },
      _count: { select: { users: true } },
    },
  })
  if (!role) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ role })
}

// PATCH /api/roles/[id] — rename/edit description, replace permission set
export async function PATCH(req, { params }) {
  const { id } = await params
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  if (!(await userHasPermission(user, 'roles.manage'))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const role = await prisma.role.findUnique({ where: { id } })
  if (!role) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const { label, description, permissionIds } = await req.json()

  // System roles: only permissions can be edited (label/desc are locked)
  const data = {}
  if (!role.isSystem) {
    if (label !== undefined) data.label = label.trim()
    if (description !== undefined) data.description = description?.trim() || null
  }

  await prisma.$transaction(async tx => {
    if (Object.keys(data).length > 0) {
      await tx.role.update({ where: { id }, data })
    }
    if (Array.isArray(permissionIds)) {
      await tx.rolePermission.deleteMany({ where: { roleId: id } })
      if (permissionIds.length > 0) {
        await tx.rolePermission.createMany({
          data: permissionIds.map(pid => ({ roleId: id, permissionId: pid })),
        })
      }
    }
  })

  const updated = await prisma.role.findUnique({
    where: { id },
    include: {
      permissions: { include: { permission: true } },
      _count: { select: { users: true } },
    },
  })

  return NextResponse.json({ role: updated })
}

// DELETE /api/roles/[id] — only custom (non-system) roles
export async function DELETE(_req, { params }) {
  const { id } = await params
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  if (!(await userHasPermission(user, 'roles.manage'))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const role = await prisma.role.findUnique({
    where: { id },
    include: { _count: { select: { users: true } } },
  })
  if (!role) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (role.isSystem) {
    return NextResponse.json({ error: 'System roles cannot be deleted' }, { status: 400 })
  }
  if (role._count.users > 0) {
    return NextResponse.json({ error: `${role._count.users} user(s) still assigned to this role` }, { status: 400 })
  }

  await prisma.role.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
