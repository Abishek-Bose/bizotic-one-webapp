// CROSS-TENANT — operator lane; do not use forOrg.
import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { requireOperator } from '@/lib/operatorGuard'

// GET /api/platform/stats — aggregate counters for the operator dashboard.
export async function GET() {
  const g = await requireOperator('platform.view')
  if (!g.ok) return g.res

  // Total orgs (excluding the internal Bizotic org).
  const [total, byStatus] = await Promise.all([
    prisma.organization.count({ where: { isInternal: false } }),
    prisma.subscription.groupBy({
      by: ['status'],
      _count: { _all: true },
      where: { organization: { isInternal: false } },
    }),
  ])

  const counts = { active: 0, trialing: 0, pastDue: 0, paused: 0, cancelled: 0 }
  for (const row of byStatus) {
    if (row.status === 'ACTIVE') counts.active = row._count._all
    else if (row.status === 'TRIALING') counts.trialing = row._count._all
    else if (row.status === 'PAST_DUE') counts.pastDue = row._count._all
    else if (row.status === 'PAUSED') counts.paused = row._count._all
    else if (row.status === 'CANCELLED') counts.cancelled = row._count._all
  }

  return NextResponse.json({ total, ...counts })
}
