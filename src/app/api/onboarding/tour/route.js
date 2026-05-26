import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

// GET /api/onboarding/tour
// Returns { show: boolean } — true only for the org owner of an org that
// hasn't dismissed the tour yet AND has completed core onboarding (so the
// tour doesn't fire during the onboarding form itself).
export async function GET() {
  const user = await getAuthUser()
  if (!user || !user.organizationId) return NextResponse.json({ show: false })

  // Only the org-owner (the original signup user) sees the tour. Subsequent
  // teammates we invite get the onboarding checklist but not the full tour.
  if (user.orgRole !== 'org-owner') return NextResponse.json({ show: false })

  const org = await prisma.organization.findUnique({
    where: { id: user.organizationId },
    select: { tourDismissedAt: true, onboardedAt: true },
  })
  const show = Boolean(org?.onboardedAt) && !org?.tourDismissedAt
  return NextResponse.json({ show })
}

// POST /api/onboarding/tour — marks the tour dismissed for this org.
export async function POST() {
  const user = await getAuthUser()
  if (!user || !user.organizationId) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }
  await prisma.organization.update({
    where: { id: user.organizationId },
    data: { tourDismissedAt: new Date() },
  })
  return NextResponse.json({ success: true })
}
