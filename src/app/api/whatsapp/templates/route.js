import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
import { DEFAULT_TEMPLATES } from '@/lib/whatsappTemplates'

// GET /api/whatsapp/templates
export async function GET() {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)
    const setting = await db.whatsAppSetting.findUnique({ where: { organizationId: user.organizationId } })
    return NextResponse.json({ templates: setting?.templates || DEFAULT_TEMPLATES })
  } catch (err) {
    return NextResponse.json({ error: 'Server error', details: err?.message }, { status: 500 })
  }
}

// POST /api/whatsapp/templates  { templates: {...} }  (admin)
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const { templates } = await req.json().catch(() => ({}))
    if (!templates || typeof templates !== 'object') {
      return NextResponse.json({ error: 'templates object is required' }, { status: 400 })
    }

    const db = forOrg(user.organizationId)
    const setting = await db.whatsAppSetting.upsert({
      where: { organizationId: user.organizationId },
      update: { templates },
      create: { templates },
    })
    return NextResponse.json({ templates: setting.templates })
  } catch (err) {
    return NextResponse.json({ error: 'Server error', details: err?.message }, { status: 500 })
  }
}
