import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'
import { sendPortalInvite } from '@/lib/email'

const appUrl = process.env.APP_URL || 'http://localhost:3000'

// GET /api/clients/[id]/portal — current portal-access status for a client.
export async function GET(_req, { params }) {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  if (!(await userHasPermission(user, 'clients.view'))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const { id } = await params
  const portalUser = await prisma.clientPortalUser.findFirst({
    where: { organizationId: user.organizationId, clientId: id },
    select: { email: true, isActive: true, lastLoginAt: true, invitedAt: true },
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json({
    enabled: Boolean(portalUser?.isActive),
    email: portalUser?.email || null,
    lastLoginAt: portalUser?.lastLoginAt || null,
    invitedAt: portalUser?.invitedAt || null,
  })
}

// POST /api/clients/[id]/portal — staff enables portal access for a client and
// sends an invite. Email defaults to the client's email; can be overridden.
export async function POST(req, { params }) {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  if (!(await userHasPermission(user, 'clients.edit'))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const { id } = await params
  const db = forOrg(user.organizationId)

  // Confirm the client belongs to this org (scoped lookup).
  const client = await db.client.findUnique({ where: { id }, select: { id: true, clientName: true, email: true } })
  if (!client) return NextResponse.json({ error: 'Client not found' }, { status: 404 })

  const body = await req.json().catch(() => ({}))
  const email = String(body.email || client.email || '').trim().toLowerCase()
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'A valid client email is required to enable portal access' }, { status: 400 })
  }

  // Explicit org scoping (raw client) keeps the compound-unique upsert simple.
  const portalUser = await prisma.clientPortalUser.upsert({
    where: { organizationId_email: { organizationId: user.organizationId, email } },
    update: { clientId: client.id, isActive: true, invitedAt: new Date() },
    create: { organizationId: user.organizationId, clientId: client.id, email, isActive: true, invitedAt: new Date() },
  })

  const org = await prisma.organization.findUnique({ where: { id: user.organizationId }, select: { name: true } })
  sendPortalInvite({
    to: email,
    clientName: client.clientName,
    firmName: org?.name,
    loginUrl: `${appUrl}/portal/login`,
  }).catch((e) => console.error('portal invite email failed:', e))

  return NextResponse.json({ success: true, portalUserId: portalUser.id })
}

// DELETE /api/clients/[id]/portal — revoke portal access for a client.
export async function DELETE(req, { params }) {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  if (!(await userHasPermission(user, 'clients.edit'))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const { id } = await params
  await prisma.clientPortalUser.updateMany({
    where: { organizationId: user.organizationId, clientId: id },
    data: { isActive: false, otpHash: null, otpExpiresAt: null },
  })
  return NextResponse.json({ success: true })
}
