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

  // Sprint 3 PR 2: seed sample client/deal/task/lead so the dashboards aren't
  // empty on first paint. Idempotent — the seeder skips orgs that already
  // have samplesSeededAt set. Best-effort: a seed failure shouldn't keep the
  // user out of their workspace.
  try {
    await prisma.$transaction(async (tx) => {
      const org = await tx.organization.findUnique({
        where: { id: user.organizationId },
        select: { samplesSeededAt: true },
      })
      if (org?.samplesSeededAt) return

      const client = await tx.client.create({
        data: {
          organizationId: user.organizationId,
          clientName: 'Acme Demo Pvt Ltd',
          clientShortCode: 'ACME-DEMO',
          gstin: '22AAAAA0000A1Z5',
          email: 'demo@acme.example',
          phone: '+91 98765 43210',
          state: 'Maharashtra',
          billingAddress: '101, Demo Towers, BKC, Mumbai, MH 400051',
          isSample: true,
        },
      })
      await tx.deal.create({
        data: {
          organizationId: user.organizationId,
          name: 'GST + Bookkeeping retainer — Acme Demo',
          value: 60000,
          stage: 'PROPOSAL',
          pipeline: 'SALES',
          probability: 60,
          description: 'Sample deal seeded during onboarding. Clear it from the Clients page when you\'re ready.',
          ownerId: user.id,
          clientId: client.id,
          expectedCloseDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          isSample: true,
        },
      })
      await tx.task.create({
        data: {
          organizationId: user.organizationId,
          clientId: client.id,
          category: 'GST',
          description: 'File GSTR-1 for Acme Demo (sample task)',
          deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          assignedById: user.id,
          teamLeaderId: user.id,
          isSample: true,
        },
      })
      await tx.lead.create({
        data: {
          organizationId: user.organizationId,
          name: 'Priya Sharma',
          company: 'Lighthouse Logistics',
          phone: '+91 90000 12345',
          email: 'priya@lighthouse.example',
          city: 'Pune',
          state: 'Maharashtra',
          status: 'NEW',
          source: 'Sample data',
          notes: 'Seeded during onboarding so the Leads board has something to play with.',
          assignedToId: user.id,
          assignedAt: new Date(),
          isSample: true,
        },
      })
      await tx.organization.update({
        where: { id: user.organizationId },
        data: { samplesSeededAt: new Date() },
      })
    })
  } catch (e) {
    console.error('sample data seed failed (non-fatal):', e)
  }

  return NextResponse.json({ success: true })
}
