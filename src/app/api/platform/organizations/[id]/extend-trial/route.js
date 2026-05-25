// CROSS-TENANT — operator lane; do not use forOrg.
import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { requireOperator } from '@/lib/operatorGuard'
import { recordOperatorAction } from '@/lib/operatorAudit'

// POST /api/platform/organizations/[id]/extend-trial
// Body: { days: number, reason?: string }
// Pushes trialEndsAt forward by N days (1..90). If the trial is already
// expired, extends from `now` so the org gets the full window back.
// Also flips status back to TRIALING if it was PAUSED/PAST_DUE due to expiry.
export async function POST(req, { params }) {
  const g = await requireOperator('platform.act')
  if (!g.ok) return g.res

  const { id: orgId } = await params
  const body = await req.json().catch(() => ({}))
  const days = Number(body?.days)
  const reason = (body?.reason || '').trim() || null

  if (!Number.isFinite(days) || days < 1 || days > 90) {
    return NextResponse.json({ error: 'days must be between 1 and 90' }, { status: 400 })
  }

  const org = await prisma.organization.findUnique({
    where: { id: orgId },
    include: { subscription: true },
  })
  if (!org) return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
  if (!org.subscription) return NextResponse.json({ error: 'Organization has no subscription' }, { status: 400 })
  if (org.subscription.status === 'ACTIVE') {
    return NextResponse.json({ error: 'Subscription is ACTIVE — no trial to extend' }, { status: 400 })
  }

  const now = new Date()
  const base = org.subscription.trialEndsAt && org.subscription.trialEndsAt > now ? org.subscription.trialEndsAt : now
  const newTrialEndsAt = new Date(base.getTime() + days * 24 * 60 * 60 * 1000)
  const previousTrialEndsAt = org.subscription.trialEndsAt
  const previousStatus = org.subscription.status

  await prisma.subscription.update({
    where: { id: org.subscription.id },
    data: {
      trialEndsAt: newTrialEndsAt,
      // If they were paused because the trial expired, put them back in trial.
      status: org.subscription.status === 'ACTIVE' ? 'ACTIVE' : 'TRIALING',
    },
  })

  await recordOperatorAction({
    operatorId: g.user.id,
    action: 'extend_trial',
    targetOrgId: orgId,
    payload: { reason, days, previousTrialEndsAt, newTrialEndsAt, previousStatus },
  })

  return NextResponse.json({ ok: true, trialEndsAt: newTrialEndsAt })
}
