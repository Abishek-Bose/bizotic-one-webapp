// CROSS-TENANT — operator lane; do not use forOrg.
import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { requireOperator } from '@/lib/operatorGuard'

// GET /api/platform/plans
// Returns every plan row so the operator's Change Plan dropdown can list them.
export async function GET() {
  const g = await requireOperator('platform.view')
  if (!g.ok) return g.res

  const plans = await prisma.plan.findMany({
    where: { isActive: true },
    orderBy: [{ code: 'asc' }, { cycle: 'asc' }],
  })
  return NextResponse.json({
    plans: plans.map((p) => ({
      id: p.id,
      code: p.code,
      cycle: p.cycle,
      name: p.name,
      amount: p.amount,
      currency: p.currency,
      userLimit: p.userLimit,
      workboardLimit: p.workboardLimit,
      gstCredits: p.gstCredits,
    })),
  })
}
