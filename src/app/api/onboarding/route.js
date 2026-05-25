import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { PLAN_LIMITS } from '@/lib/plans'
import { sendTrialWelcome } from '@/lib/email'

const TRIAL_DAYS = 14

// POST /api/onboarding — save firm profile and start the BASIC trial.
export async function POST(req) {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  if (!user.organizationId) return NextResponse.json({ error: 'No organization' }, { status: 400 })

  const body = await req.json()
  const firmName = typeof body.firmName === 'string' ? body.firmName.trim() : ''
  const gstin = typeof body.gstin === 'string' ? body.gstin.trim() : ''
  const teamSize = typeof body.teamSize === 'string' ? body.teamSize.trim() : ''

  if (!firmName) return NextResponse.json({ error: 'Firm name is required' }, { status: 400 })

  const basic = await prisma.plan.findFirst({ where: { code: 'BASIC', cycle: 'ANNUAL' } })

  await prisma.$transaction(async (tx) => {
    await tx.organization.update({
      where: { id: user.organizationId },
      data: {
        name: firmName,
        gstin: gstin || null,
        teamSize: teamSize || null,
        onboardedAt: new Date(),
        gstCreditBalance: PLAN_LIMITS.BASIC.gstCredits,
        gstOverageCount: 0,
      },
    })

    const existing = await tx.subscription.findUnique({ where: { organizationId: user.organizationId } })
    if (!existing && basic) {
      await tx.subscription.create({
        data: {
          organizationId: user.organizationId,
          planId: basic.id,
          status: 'TRIALING',
          trialEndsAt: new Date(Date.now() + TRIAL_DAYS * 24 * 60 * 60 * 1000),
        },
      })
    }
  })

  // Day-0 welcome email — sent once (the drip cron skips a template that has a
  // SentEmail row), best-effort so it never blocks onboarding.
  try {
    const created = await prisma.sentEmail.create({
      data: { organizationId: user.organizationId, template: 'trial_welcome' },
    }).then(() => true).catch(() => false) // unique(org,template) → false if already sent
    if (created) {
      await sendTrialWelcome({ to: user.email, name: user.name })
    }
  } catch (e) {
    console.error('welcome email failed (non-fatal):', e)
  }

  return NextResponse.json({ success: true })
}
