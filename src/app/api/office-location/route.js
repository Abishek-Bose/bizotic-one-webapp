import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'

// GET — any authenticated user. Returns null if not yet configured.
export async function GET() {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

    // Office location is now per-org (one row per organization, scoped by the
    // tenant extension), so look it up with findFirst rather than the old
    // global singleton id.
    const location = await db.officeLocation.findFirst({})
    return NextResponse.json({ location })
  } catch (err) {
    console.error('GET /api/office-location error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// PUT — admin only. Upserts the singleton row.
export async function PUT(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const db = forOrg(user.organizationId)

    const body = await req.json()
    const lat = typeof body.lat === 'number' ? body.lat : parseFloat(body.lat)
    const lng = typeof body.lng === 'number' ? body.lng : parseFloat(body.lng)
    const radiusMeters = parseInt(body.radiusMeters, 10)
    const ipAllowlist = Array.isArray(body.ipAllowlist)
      ? body.ipAllowlist.map(s => String(s).trim()).filter(Boolean)
      : []

    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      return NextResponse.json({ error: 'lat must be a number between -90 and 90' }, { status: 400 })
    }
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      return NextResponse.json({ error: 'lng must be a number between -180 and 180' }, { status: 400 })
    }
    if (!Number.isFinite(radiusMeters) || radiusMeters < 10 || radiusMeters > 50000) {
      return NextResponse.json({ error: 'radiusMeters must be between 10 and 50000' }, { status: 400 })
    }

    // One office-location row per org (scoped by the tenant extension). The
    // old global `id: 'default'` singleton no longer applies, so locate the
    // org's row via findFirst and update it if present, otherwise create one.
    const existing = await db.officeLocation.findFirst({})
    const location = existing
      ? await db.officeLocation.update({
          where: { id: existing.id },
          data: { lat, lng, radiusMeters, ipAllowlist, updatedById: user.id },
        })
      : await db.officeLocation.create({
          data: { lat, lng, radiusMeters, ipAllowlist, updatedById: user.id },
        })

    return NextResponse.json({ location })
  } catch (err) {
    console.error('PUT /api/office-location error:', err)
    return NextResponse.json(
      { error: err?.message || 'Server error', code: err?.code || null },
      { status: 500 }
    )
  }
}
