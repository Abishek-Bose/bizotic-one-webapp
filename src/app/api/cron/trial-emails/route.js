import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import {
  sendTrialGstinNudge, sendTrialTeamNudge, sendTrialStatus, sendTrialEndingSoon,
} from '@/lib/email'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const DAY = 24 * 60 * 60 * 1000

// GET /api/cron/trial-emails?key=<JWT_SECRET>
// Daily drip for trialing organizations. Sends at most one due template per org
// per run; each template is sent at most once per org (SentEmail uniqueness).
export async function GET(req) {
  const { searchParams } = new URL(req.url)
  if (searchParams.get('key') !== process.env.JWT_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const now = Date.now()
  const orgs = await prisma.organization.findMany({
    where: { isInternal: false, subscription: { is: { status: 'TRIALING' } } },
    include: { subscription: true },
  })

  let sent = 0
  for (const org of orgs) {
    const start = (org.onboardedAt || org.createdAt).getTime()
    const ageDays = Math.floor((now - start) / DAY)
    const trialEndsAt = org.subscription?.trialEndsAt
    const endingSoon = trialEndsAt && trialEndsAt.getTime() - now <= 2 * DAY && trialEndsAt.getTime() > now
    const daysLeft = trialEndsAt ? Math.max(0, Math.ceil((trialEndsAt.getTime() - now) / DAY)) : 0

    // Highest-priority unsent, due stage. ending-soon takes precedence.
    const candidates = []
    if (endingSoon) candidates.push('trial_ending')
    if (ageDays >= 7) candidates.push('trial_status')
    if (ageDays >= 3) candidates.push('trial_team')
    if (ageDays >= 1) candidates.push('trial_gstin')

    const owner = await prisma.user.findFirst({
      where: { organizationId: org.id, OR: [{ orgRole: 'org-owner' }, { role: 'admin' }], isDeleted: false },
      orderBy: { createdAt: 'asc' },
      select: { email: true, name: true },
    })
    if (!owner) continue

    for (const template of candidates) {
      // Claim the template atomically; if the row already exists, skip.
      const claimed = await prisma.sentEmail
        .create({ data: { organizationId: org.id, template } })
        .then(() => true)
        .catch(() => false)
      if (!claimed) continue

      try {
        if (template === 'trial_ending') await sendTrialEndingSoon({ to: owner.email, name: owner.name })
        else if (template === 'trial_status') await sendTrialStatus({ to: owner.email, name: owner.name, daysLeft })
        else if (template === 'trial_team') await sendTrialTeamNudge({ to: owner.email, name: owner.name })
        else if (template === 'trial_gstin') await sendTrialGstinNudge({ to: owner.email, name: owner.name })
        sent++
      } catch (e) {
        console.error(`trial-email ${template} failed for ${org.id}:`, e)
      }
      break // one email per org per run
    }
  }

  return NextResponse.json({ ok: true, orgsChecked: orgs.length, sent })
}
