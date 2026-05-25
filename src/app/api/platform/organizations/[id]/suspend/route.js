// CROSS-TENANT — operator lane; do not use forOrg.
import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { requireOperator } from '@/lib/operatorGuard'
import { recordOperatorAction } from '@/lib/operatorAudit'

// POST /api/platform/organizations/[id]/suspend
// Body: { reason?: string }
// Sets subscription.status = PAUSED. Does NOT call Razorpay — operator
// reconciles payment provider manually; audit captures the human reason.
export async function POST(req, { params }) {
  const g = await requireOperator('platform.act')
  if (!g.ok) return g.res

  const { id: orgId } = await params
  const body = await req.json().catch(() => ({}))
  const reason = (body?.reason || '').trim() || null

  const org = await prisma.organization.findUnique({
    where: { id: orgId },
    include: { subscription: true },
  })
  if (!org) return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
  if (org.isInternal) return NextResponse.json({ error: 'Cannot suspend the internal org' }, { status: 400 })
  if (!org.subscription) return NextResponse.json({ error: 'Organization has no subscription' }, { status: 400 })

  const previousStatus = org.subscription.status
  await prisma.subscription.update({
    where: { id: org.subscription.id },
    data: { status: 'PAUSED' },
  })

  await recordOperatorAction({
    operatorId: g.user.id,
    action: 'suspend',
    targetOrgId: orgId,
    payload: { reason, previousStatus },
  })

  return NextResponse.json({ ok: true })
}
