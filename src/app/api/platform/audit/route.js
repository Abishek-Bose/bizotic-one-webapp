// CROSS-TENANT — operator lane; do not use forOrg.
import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { requireOperator } from '@/lib/operatorGuard'

// GET /api/platform/audit?orgId=&action=&page=&limit=
// Reverse-chronological log of every operator action. Operators read their own
// trail (and each other's) for accountability; org admins never see this.
export async function GET(req) {
  const g = await requireOperator('platform.view')
  if (!g.ok) return g.res

  const { searchParams } = new URL(req.url)
  const orgId = searchParams.get('orgId') || undefined
  const action = searchParams.get('action') || undefined
  const page = Math.max(parseInt(searchParams.get('page') || '1', 10), 1)
  const limit = Math.min(Math.max(parseInt(searchParams.get('limit') || '50', 10), 1), 200)

  const where = {}
  if (orgId) where.targetOrgId = orgId
  if (action) where.action = action

  const [entries, total] = await Promise.all([
    prisma.operatorAuditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.operatorAuditLog.count({ where }),
  ])

  // Resolve operator names + target org names in a couple of batch queries
  // rather than relying on a relation Prisma can't enforce cross-tenant.
  const operatorIds = [...new Set(entries.map((e) => e.operatorId).filter(Boolean))]
  const targetOrgIds = [...new Set(entries.map((e) => e.targetOrgId).filter(Boolean))]
  const [operators, orgs] = await Promise.all([
    operatorIds.length
      ? prisma.user.findMany({ where: { id: { in: operatorIds } }, select: { id: true, name: true, email: true } })
      : [],
    targetOrgIds.length
      ? prisma.organization.findMany({ where: { id: { in: targetOrgIds } }, select: { id: true, name: true, slug: true } })
      : [],
  ])
  const operatorById = Object.fromEntries(operators.map((u) => [u.id, u]))
  const orgById = Object.fromEntries(orgs.map((o) => [o.id, o]))

  return NextResponse.json({
    entries: entries.map((e) => ({
      id: e.id,
      action: e.action,
      createdAt: e.createdAt,
      operator: operatorById[e.operatorId] || { id: e.operatorId, name: null, email: null },
      targetOrg: e.targetOrgId ? orgById[e.targetOrgId] || { id: e.targetOrgId, name: null, slug: null } : null,
      targetUserId: e.targetUserId,
      payload: e.payload,
    })),
    total, page, limit, totalPages: Math.ceil(total / limit),
  })
}
