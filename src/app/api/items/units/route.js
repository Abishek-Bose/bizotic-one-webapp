import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
// GET /api/items/units â€” List all item units
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!['admin', 'sub-admin', 'bdm'].includes(user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const search = searchParams.get('search')

    const where = search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { shortName: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}

    const units = await db.itemUnit.findMany({
      where,
      include: { _count: { select: { items: true } } },
      orderBy: { name: 'asc' },
    })

    return NextResponse.json({ units })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// POST /api/items/units â€” Create unit (Admin only)
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!isAdmin(user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { name, shortName } = await req.json()

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'Unit name is required' }, { status: 400 })
    }

    if (!shortName || !shortName.trim()) {
      return NextResponse.json({ error: 'Short name is required' }, { status: 400 })
    }

    const existing = await db.itemUnit.findUnique({
      where: { name: name.trim() }
    })

    if (existing) {
      return NextResponse.json({ error: 'Unit already exists' }, { status: 409 })
    }

    const unit = await db.itemUnit.create({
      data: { name: name.trim(), shortName: shortName.trim() },
      include: { _count: { select: { items: true } } },
    })

    return NextResponse.json({ unit }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
