import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getPortalUser, portalScope } from '@/lib/portalAuth'

// GET /api/portal/consent — current opt-out state for the portal client.
export async function GET() {
  const portalUser = await getPortalUser()
  if (!portalUser) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const scope = portalScope(portalUser)
  const consent = await prisma.clientCommsConsent.findUnique({ where: { clientId: scope.clientId } })
  return NextResponse.json({ whatsappOptedOut: consent?.whatsappOptedOut === true })
}

// POST /api/portal/consent  { whatsappOptedOut }
// A client opts in/out of automated WhatsApp messages from the portal.
export async function POST(req) {
  const portalUser = await getPortalUser()
  if (!portalUser) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const scope = portalScope(portalUser)

  const { whatsappOptedOut } = await req.json().catch(() => ({}))
  const optedOut = whatsappOptedOut === true

  const consent = await prisma.clientCommsConsent.upsert({
    where: { clientId: scope.clientId },
    update: { whatsappOptedOut: optedOut, optedOutAt: optedOut ? new Date() : null },
    create: {
      organizationId: scope.organizationId,
      clientId: scope.clientId,
      whatsappOptedOut: optedOut,
      optedOutAt: optedOut ? new Date() : null,
    },
  })
  return NextResponse.json({ whatsappOptedOut: consent.whatsappOptedOut })
}
