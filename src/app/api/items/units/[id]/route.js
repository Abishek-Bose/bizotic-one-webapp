import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
// PUT /api/items/units/[id] — Update unit (Admin only)
export async function PUT(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!isAdmin(user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params
    const { name, shortName } = await req.json()

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'Unit name is required' }, { status: 400 })
    }

    if (!shortName || !shortName.trim()) {
      return NextResponse.json({ error: 'Short name is required' }, { status: 400 })
    }

    const existing = await db.itemUnit.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Unit not found' }, { status: 404 })
    }

    // Check uniqueness if name changed
    if (name.trim() !== existing.name) {
      const duplicate = await db.itemUnit.findUnique({
        where: { name: name.trim() }
      })
      if (duplicate) {
        return NextResponse.json({ error: 'Unit already exists' }, { status: 409 })
      }
    }

    const unit = await db.itemUnit.update({
      where: { id },
      data: { name: name.trim(), shortName: shortName.trim() },
      include: { _count: { select: { items: true } } },
    })

    return NextResponse.json({ unit })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// DELETE /api/items/units/[id] — Delete unit (Admin only)
export async function DELETE(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!isAdmin(user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params

    const existing = await db.itemUnit.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Unit not found' }, { status: 404 })
    }

    const itemCount = await db.item.count({ where: { unitId: id } })
    if (itemCount > 0) {
      return NextResponse.json(
        { error: 'Cannot delete unit with existing items. Remove items first.' },
        { status: 400 }
      )
    }

    await db.itemUnit.delete({ where: { id } })

    return NextResponse.json({ success: true, message: 'Unit deleted' })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
