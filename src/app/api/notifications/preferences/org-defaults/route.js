import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'
import { eventsByAudience } from '@/lib/notificationEvents'

// Admin org-default preference rows. Writes recipientId = null for the
// caller's organization. Gated by settings.edit.
//
// GET /api/notifications/preferences/org-defaults?audience=staff|client
// PUT /api/notifications/preferences/org-defaults  { audience, eventType, email, whatsapp, inApp }
export async function GET(req) {
  try {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  if (!(await userHasPermission(user, 'settings.view'))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const { searchParams } = new URL(req.url)
  const audience = searchParams.get('audience') === 'client' ? 'client' : 'staff'
  const cat = eventsByAudience(audience)

  const db = forOrg(user.organizationId)
  const rows = await db.notificationPreference.findMany({
    where: { scope: audience, recipientId: null },
  })
  const byEvent = new Map(rows.map((r) => [r.eventType, r]))

  const events = Object.entries(cat).map(([key, def]) => {
    const row = byEvent.get(key)
    return {
      key,
      label: def.label,
      module: def.module,
      catalogDefault: def.defaultChannels,
      current: row
        ? { email: row.email, whatsapp: row.whatsapp, inApp: row.inApp }
        : def.defaultChannels,
      isCustom: !!row,
    }
  })
  return NextResponse.json({ audience, events })
  } catch (err) {
    console.error('org-defaults GET error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

export async function PUT(req) {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  if (!(await userHasPermission(user, 'settings.edit'))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const body = await req.json().catch(() => ({}))
  const audience = body.audience === 'client' ? 'client' : 'staff'
  const { eventType, email, whatsapp, inApp } = body
  if (!eventType) return NextResponse.json({ error: 'eventType required' }, { status: 400 })
  const cat = eventsByAudience(audience)
  if (!cat[eventType]) return NextResponse.json({ error: 'Unknown event' }, { status: 400 })

  const db = forOrg(user.organizationId)
  const data = { email: !!email, whatsapp: !!whatsapp, inApp: !!inApp }
  // Org-default rows have recipientId IS NULL, which Postgres treats as
  // distinct from other NULLs — so the compound unique doesn't enforce
  // uniqueness here. Use manual find + update/create.
  const existing = await db.notificationPreference.findFirst({
    where: { scope: audience, recipientId: null, eventType },
  })
  const row = existing
    ? await db.notificationPreference.update({ where: { id: existing.id }, data })
    : await db.notificationPreference.create({ data: { scope: audience, recipientId: null, eventType, ...data } })
  return NextResponse.json({ preference: row })
}
