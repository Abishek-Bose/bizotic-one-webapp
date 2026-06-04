import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
// GET /api/items/categories â€” List all item categories
export async function GET() {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    // Any authenticated user may LIST item categories — billing pickers across
    // all roles need them. Mutations stay admin-only below.
    const db = forOrg(user.organizationId)

    const categories = await db.itemCategory.findMany({
      include: { _count: { select: { items: true } } },
      orderBy: { name: 'asc' },
    })

    return NextResponse.json({ categories })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// POST /api/items/categories â€” Create category (Admin only)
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

    const { name } = await req.json()

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'Category name is required' }, { status: 400 })
    }

    const existing = await db.itemCategory.findUnique({
      where: { name: name.trim() }
    })

    if (existing) {
      return NextResponse.json({ error: 'Category already exists' }, { status: 409 })
    }

    const category = await db.itemCategory.create({
      data: { name: name.trim() },
      include: { _count: { select: { items: true } } },
    })

    return NextResponse.json({ category }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
