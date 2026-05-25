// CROSS-TENANT — operator lane; do not use forOrg.
import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { requireOperator } from '@/lib/operatorGuard'
import { recordOperatorAction } from '@/lib/operatorAudit'

// POST /api/platform/organizations/[id]/change-plan
// Body: { planId: string, reason?: string }
// Switches the org's subscription to a different plan row. Deliberately does
// NOT call Razorpay — operator handles any provider-side migration manually.
export async function POST(req, { params }) {
  const g = await requireOperator('platform.act')
  if (!g.ok) return g.res

  const { id: orgId } = await params
  const body = await req.json().catch(() => ({}))
  const planId = (body?.planId || '').trim()
  const reason = (body?.reason || '').trim() || null

  if (!planId) return NextResponse.json({ error: 'planId is required' }, { status: 400 })

  const [org, plan] = await Promise.all([
    prisma.organization.findUnique({ where: { id: orgId }, include: { subscription: true } }),
    prisma.plan.findUnique({ where: { id: planId } }),
  ])
  if (!org) return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
  if (!org.subscription) return NextResponse.json({ error: 'Organization has no subscription' }, { status: 400 })
  if (!plan) return NextResponse.json({ error: 'Plan not found' }, { status: 404 })

  const previousPlanId = org.subscription.planId
  await prisma.subscription.update({
    where: { id: org.subscription.id },
    data: { planId },
  })

  await recordOperatorAction({
    operatorId: g.user.id,
    action: 'change_plan',
    targetOrgId: orgId,
    payload: { reason, previousPlanId, newPlanId: planId, newPlanCode: plan.code, newPlanCycle: plan.cycle },
  })

  return NextResponse.json({ ok: true })
}
