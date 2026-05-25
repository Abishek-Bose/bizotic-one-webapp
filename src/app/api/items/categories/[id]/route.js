import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
// PUT /api/items/categories/[id] — Update category (Admin only)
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
    const { name } = await req.json()

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'Category name is required' }, { status: 400 })
    }

    const existing = await db.itemCategory.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Category not found' }, { status: 404 })
    }

    // Check uniqueness if name changed
    if (name.trim() !== existing.name) {
      const duplicate = await db.itemCategory.findUnique({
        where: { name: name.trim() }
      })
      if (duplicate) {
        return NextResponse.json({ error: 'Category already exists' }, { status: 409 })
      }
    }

    const category = await db.itemCategory.update({
      where: { id },
      data: { name: name.trim() },
      include: { _count: { select: { items: true } } },
    })

    return NextResponse.json({ category })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// DELETE /api/items/categories/[id] — Delete category (Admin only)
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

    const existing = await db.itemCategory.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Category not found' }, { status: 404 })
    }

    const itemCount = await db.item.count({ where: { categoryId: id } })
    if (itemCount > 0) {
      return NextResponse.json(
        { error: 'Cannot delete category with existing items. Remove items first.' },
        { status: 400 }
      )
    }

    await db.itemCategory.delete({ where: { id } })

    return NextResponse.json({ success: true, message: 'Category deleted' })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
