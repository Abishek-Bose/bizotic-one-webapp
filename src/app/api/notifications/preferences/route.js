import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { eventsByAudience } from '@/lib/notificationEvents'

// Self-service notification preferences for the calling staff user.
//
// GET /api/notifications/preferences
//   → { events: [{key, label, module, defaultChannels, current, isOverride}], orgDefaults: {...} }
// PUT /api/notifications/preferences  { eventType, email, whatsapp, inApp }
//   → upsert a per-user override row (writes recipientId = current user)
export async function GET() {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  const db = forOrg(user.organizationId)
  const staffEvents = eventsByAudience('staff')

  const rows = await db.notificationPreference.findMany({
    where: { scope: 'user', OR: [{ recipientId: user.id }, { recipientId: null }] },
  })
  const perUser = new Map()
  const orgDefaults = new Map()
  for (const r of rows) {
    if (r.recipientId === user.id) perUser.set(r.eventType, r)
    else if (r.recipientId === null) orgDefaults.set(r.eventType, r)
  }

  const events = Object.entries(staffEvents).map(([key, def]) => {
    const override = perUser.get(key)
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
      orgDefault: orgDefault
        ? { email: orgDefault.email, whatsapp: orgDefault.whatsapp, inApp: orgDefault.inApp }
        : null,
      current: effective,
      isOverride: !!override,
    }
  })

  return NextResponse.json({ events })
}

export async function PUT(req) {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  const { eventType, email, whatsapp, inApp } = await req.json().catch(() => ({}))
  if (!eventType) return NextResponse.json({ error: 'eventType required' }, { status: 400 })
  const staffEvents = eventsByAudience('staff')
  if (!staffEvents[eventType]) return NextResponse.json({ error: 'Unknown event' }, { status: 400 })

  const db = forOrg(user.organizationId)
  const data = { email: !!email, whatsapp: !!whatsapp, inApp: !!inApp }
  const row = await db.notificationPreference.upsert({
    where: {
      organizationId_scope_recipientId_eventType: {
        organizationId: user.organizationId,
        scope: 'user',
        recipientId: user.id,
        eventType,
      },
    },
    update: data,
    create: { scope: 'user', recipientId: user.id, eventType, ...data },
  })
  return NextResponse.json({ preference: row })
}

// DELETE /api/notifications/preferences?eventType=…  — clear per-user override (revert to org default)
export async function DELETE(req) {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const eventType = searchParams.get('eventType')
  if (!eventType) return NextResponse.json({ error: 'eventType required' }, { status: 400 })

  const db = forOrg(user.organizationId)
  await db.notificationPreference.deleteMany({
    where: { scope: 'user', recipientId: user.id, eventType },
  })
  return NextResponse.json({ ok: true })
}
