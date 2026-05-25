// CROSS-TENANT — operator lane; do not use forOrg.
// Lists users for a specific customer org so the operator can pick who to
// view-as. Only returns active, non-deleted, non-operator users.
import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { requireOperator } from '@/lib/operatorGuard'

export async function GET(_req, { params }) {
  const g = await requireOperator('platform.view_as')
  if (!g.ok) return g.res

  const { id: orgId } = await params
  const org = await prisma.organization.findUnique({
    where: { id: orgId },
    select: { id: true, isInternal: true, name: true, slug: true },
  })
  if (!org) return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
  if (org.isInternal) return NextResponse.json({ error: 'Cannot view-as the internal org' }, { status: 400 })

  const users = await prisma.user.findMany({
    where: {
      organizationId: orgId,
      isActive: true,
      isDeleted: false,
      role: { not: 'platform_owner' },
    },
    select: { id: true, name: true, email: true, role: true, orgRole: true },
    orderBy: [{ orgRole: 'asc' }, { name: 'asc' }],
  })

  return NextResponse.json({ org, users })
}
