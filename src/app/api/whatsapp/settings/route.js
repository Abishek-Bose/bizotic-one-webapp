import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'

// GET /api/whatsapp/settings — per-org automation toggles (admin).
export async function GET() {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

    const db = forOrg(user.organizationId)
    const setting = await db.whatsAppSetting.findUnique({ where: { organizationId: user.organizationId } })
    return NextResponse.json({
      setting: setting || {
        remindersEnabled: false, paymentNudgesEnabled: false, broadcastsEnabled: false,
        senderNumber: null, templates: null,
      },
    })
  } catch (err) {
    return NextResponse.json({ error: 'Server error', details: err?.message }, { status: 500 })
  }
}

// PUT /api/whatsapp/settings — update toggles + sender (admin only).
export async function PUT(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const body = await req.json().catch(() => ({}))
    const data = {}
    if (typeof body.remindersEnabled === 'boolean') data.remindersEnabled = body.remindersEnabled
    if (typeof body.paymentNudgesEnabled === 'boolean') data.paymentNudgesEnabled = body.paymentNudgesEnabled
    if (typeof body.broadcastsEnabled === 'boolean') data.broadcastsEnabled = body.broadcastsEnabled
    if ('senderNumber' in body) data.senderNumber = body.senderNumber || null

    const db = forOrg(user.organizationId)
    const setting = await db.whatsAppSetting.upsert({
      where: { organizationId: user.organizationId },
      update: data,
      create: { ...data },
    })
    return NextResponse.json({ setting })
  } catch (err) {
    return NextResponse.json({ error: 'Server error', details: err?.message }, { status: 500 })
  }
}
