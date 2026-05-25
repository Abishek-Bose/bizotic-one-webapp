import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'

// GET /api/task-category-deadlines — list configured per-category deadlines
// for non-MCA accounting sections. Optional `?categories=A,B,C` filter scopes
// to one section's category bundle. Any authenticated user may read (the
// New Task form needs it to pre-fill); only admins can write.
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const categoriesParam = searchParams.get('categories')
    const where = categoriesParam
      ? { category: { in: categoriesParam.split(',').map(c => c.trim()).filter(Boolean) } }
      : {}

    const deadlines = await db.taskCategoryDeadline.findMany({
      where,
      orderBy: { category: 'asc' },
    })
    return NextResponse.json({ deadlines })
  } catch (err) {
    console.error('GET /api/task-category-deadlines error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// PUT /api/task-category-deadlines — set or clear the deadline for one
// category. A null/empty `deadline` removes the row. Admin only.
export async function PUT(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const db = forOrg(user.organizationId)

    const body = await req.json().catch(() => ({}))
    const category = typeof body.category === 'string' ? body.category.trim() : ''
    if (!category) {
      return NextResponse.json({ error: 'category is required' }, { status: 400 })
    }

    // Empty / null deadline → clear it (idempotent — no error if absent).
    if (!body.deadline) {
      await db.taskCategoryDeadline.deleteMany({ where: { category } })
      return NextResponse.json({ success: true, cleared: true })
    }

    const deadline = new Date(body.deadline)
    if (isNaN(deadline.getTime())) {
      return NextResponse.json({ error: 'Invalid deadline date' }, { status: 400 })
    }

    const entry = await db.taskCategoryDeadline.upsert({
      where: { category },
      update: { deadline },
      create: { category, deadline },
    })
    return NextResponse.json({ deadline: entry })
  } catch (err) {
    console.error('PUT /api/task-category-deadlines error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
