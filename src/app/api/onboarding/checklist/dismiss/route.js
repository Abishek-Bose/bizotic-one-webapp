import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

// POST /api/onboarding/checklist/dismiss — hide the checklist for this org.
export async function POST() {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  if (!user.organizationId) return NextResponse.json({ error: 'No organization' }, { status: 400 })

  await prisma.organization.update({
    where: { id: user.organizationId },
    data: { onboardingChecklistDismissedAt: new Date() },
  })
  return NextResponse.json({ success: true })
}
