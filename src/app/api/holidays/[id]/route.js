import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
const ALLOWED_TYPES = ['GAZETTED', 'RESTRICTED', 'COMPANY', 'OPTIONAL']

export async function GET(_req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)
    const { id } = await params
    const holiday = await db.holiday.findUnique({ where: { id } })
    if (!holiday) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ holiday })
  } catch (err) {
    console.error('GET /api/holidays/[id] error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

export async function PUT(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const db = forOrg(user.organizationId)

    const { id } = await params
    const existing = await db.holiday.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const body = await req.json()
    const data = {}
    if (body.name !== undefined) data.name = String(body.name).trim()
    if (body.date !== undefined) data.date = new Date(body.date)
    if (body.endDate !== undefined) data.endDate = body.endDate ? new Date(body.endDate) : null
    if (body.type !== undefined) {
      if (!ALLOWED_TYPES.includes(body.type)) {
        return NextResponse.json({ error: 'Invalid type' }, { status: 400 })
      }
      data.type = body.type
    }
    if (body.locations !== undefined) {
      data.locations = Array.isArray(body.locations)
        ? body.locations.map(l => String(l).trim()).filter(Boolean)
        : []
    }
    if (body.isActive !== undefined) data.isActive = Boolean(body.isActive)
    if (body.notes !== undefined) data.notes = body.notes?.trim() || null

    const holiday = await db.holiday.update({ where: { id }, data })
    return NextResponse.json({ holiday })
  } catch (err) {
    if (err?.code === 'P2002') {
      return NextResponse.json({ error: 'A holiday with this name and date already exists' }, { status: 409 })
    }
    console.error('PUT /api/holidays/[id] error:', err)
    return NextResponse.json({ error: err?.message || 'Server error' }, { status: 500 })
  }
}

export async function DELETE(_req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const db = forOrg(user.organizationId)

    const { id } = await params
    await db.holiday.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('DELETE /api/holidays/[id] error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
