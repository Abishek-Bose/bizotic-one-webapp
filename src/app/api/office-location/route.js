import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
const SINGLETON_ID = 'default'

// GET — any authenticated user. Returns null if not yet configured.
export async function GET() {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

    const location = await prisma.officeLocation.findUnique({ where: { id: SINGLETON_ID } })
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

    const location = await prisma.officeLocation.upsert({
      where: { id: SINGLETON_ID },
      create: { id: SINGLETON_ID, lat, lng, radiusMeters, ipAllowlist, updatedById: user.id },
      update: { lat, lng, radiusMeters, ipAllowlist, updatedById: user.id },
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
