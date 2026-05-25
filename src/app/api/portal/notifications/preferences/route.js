import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getPortalUser, portalScope } from '@/lib/portalAuth'
import { eventsByAudience } from '@/lib/notificationEvents'

// Client-portal preferences. Same matrix shape as the staff endpoint but
// client-audience events only; gated by portalUser.clientId.
//
// Also surfaces the legacy ClientCommsConsent.whatsappOptedOut as a master
// switch — when true, WhatsApp is hard-cut regardless of per-event toggles.
export async function GET() {
  const portalUser = await getPortalUser()
  if (!portalUser) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const scope = portalScope(portalUser)

  const clientEvents = eventsByAudience('client')
  const [rows, consent] = await Promise.all([
    prisma.notificationPreference.findMany({
      where: { ...scope, scope: 'client', OR: [{ recipientId: scope.clientId }, { recipientId: null }] },
    }),
    prisma.clientCommsConsent.findUnique({ where: { clientId: scope.clientId }, select: { whatsappOptedOut: true } }),
  ])
  const perClient = new Map()
  const orgDefaults = new Map()
  for (const r of rows) {
    if (r.recipientId === scope.clientId) perClient.set(r.eventType, r)
    else if (r.recipientId === null) orgDefaults.set(r.eventType, r)
  }

  const events = Object.entries(clientEvents).map(([key, def]) => {
    const override = perClient.get(key)
    const orgDefault = orgDefaults.get(key)
    const effective = override
      ? { email: override.email, whatsapp: override.whatsapp, inApp: override.inApp }
      : orgDefault
        ? { email: orgDefault.email, whatsapp: orgDefault.whatsapp, inApp: orgDefault.inApp }
        : def.defaultChannels
    return {
      key,
      label: def.label,
      module: def.module,
      defaultChannels: def.defaultChannels,
      current: effective,
      isOverride: !!override,
    }
  })

  return NextResponse.json({
    events,
    whatsappOptedOut: consent?.whatsappOptedOut === true,
  })
}

export async function PUT(req) {
  const portalUser = await getPortalUser()
  if (!portalUser) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const scope = portalScope(portalUser)

  const body = await req.json().catch(() => ({}))

  // Master WhatsApp opt-out toggle.
  if ('whatsappOptedOut' in body) {
    const optedOut = body.whatsappOptedOut === true
    await prisma.clientCommsConsent.upsert({
      where: { clientId: scope.clientId },
      update: { whatsappOptedOut: optedOut, optedOutAt: optedOut ? new Date() : null },
      create: {
        organizationId: scope.organizationId,
        clientId: scope.clientId,
        whatsappOptedOut: optedOut,
        optedOutAt: optedOut ? new Date() : null,
      },
    })
    return NextResponse.json({ whatsappOptedOut: optedOut })
  }

  // Per-event preference upsert.
  const { eventType, email, whatsapp, inApp } = body
  if (!eventType) return NextResponse.json({ error: 'eventType required' }, { status: 400 })
  const clientEvents = eventsByAudience('client')
  if (!clientEvents[eventType]) return NextResponse.json({ error: 'Unknown event' }, { status: 400 })

  const data = { email: !!email, whatsapp: !!whatsapp, inApp: !!inApp }
  const row = await prisma.notificationPreference.upsert({
    where: {
      organizationId_scope_recipientId_eventType: {
        organizationId: scope.organizationId,
        scope: 'client',
        recipientId: scope.clientId,
        eventType,
      },
    },
    update: data,
    create: {
      organizationId: scope.organizationId,
      scope: 'client',
      recipientId: scope.clientId,
      eventType,
      ...data,
    },
  })
  return NextResponse.json({ preference: row })
}
