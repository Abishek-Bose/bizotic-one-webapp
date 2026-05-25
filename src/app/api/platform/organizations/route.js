// CROSS-TENANT — operator lane; do not use forOrg.
import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { requireOperator } from '@/lib/operatorGuard'

// GET /api/platform/organizations?search=&status=&page=&limit=
// Lists every customer organization (excluding the internal Bizotic org) with
// its subscription, plan, and active user count.
export async function GET(req) {
  const g = await requireOperator('platform.view')
  if (!g.ok) return g.res

  const { searchParams } = new URL(req.url)
  const search = searchParams.get('search')?.trim() || ''
  const status = searchParams.get('status')
  const page = Math.max(parseInt(searchParams.get('page') || '1', 10), 1)
  const limit = Math.min(Math.max(parseInt(searchParams.get('limit') || '25', 10), 1), 100)

  const where = { isInternal: false }
  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { slug: { contains: search, mode: 'insensitive' } },
      { gstin: { contains: search, mode: 'insensitive' } },
    ]
  }
  if (status) where.subscription = { status }

  const [organizations, total] = await Promise.all([
    prisma.organization.findMany({
      where,
      include: {
        subscription: { include: { plan: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.organization.count({ where }),
  ])

  // User.organizationId is a loose scalar (no @relation), so the user count
  // can't come from include._count — do a separate grouped query and merge.
  const orgIds = organizations.map((o) => o.id)
  const userCounts = orgIds.length
    ? await prisma.user.groupBy({
        by: ['organizationId'],
        where: { organizationId: { in: orgIds }, isActive: true, isDeleted: false },
        _count: { _all: true },
      })
    : []
  const userCountByOrg = Object.fromEntries(userCounts.map((row) => [row.organizationId, row._count._all]))

  return NextResponse.json({
    organizations: organizations.map((o) => ({
      id: o.id,
      name: o.name,
      slug: o.slug,
      gstin: o.gstin,
      createdAt: o.createdAt,
      onboardedAt: o.onboardedAt,
      userCount: userCountByOrg[o.id] || 0,
      subscription: o.subscription ? {
        status: o.subscription.status,
        trialEndsAt: o.subscription.trialEndsAt,
        currentPeriodEnd: o.subscription.currentPeriodEnd,
        plan: o.subscription.plan
          ? { id: o.subscription.plan.id, code: o.subscription.plan.code, cycle: o.subscription.plan.cycle }
          : null,
      } : null,
    })),
    total, page, limit, totalPages: Math.ceil(total / limit),
  })
}
