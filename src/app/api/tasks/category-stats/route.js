import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'

// GET /api/tasks/category-stats?categories=ITR1,ITR2,...
//
// Generic counts-per-category endpoint for the accounting overview pages
// (Income Tax, Balance Sheet, CA Certificate, etc.). One round-trip groups
// tasks by (category, status), plus a second query for "completed this
// month" rollups using `completedAt`.
//
// Response shape (mirrors /api/mca/overview so the UI can be shared):
//   {
//     asOf: ISO string,
//     categories: { <name>: { total, pending, completed, completedThisMonth } }
//   }
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const raw = (searchParams.get('categories') || '').trim()
    const categories = raw
      ? raw.split(',').map(c => c.trim()).filter(Boolean)
      : []

    if (categories.length === 0) {
      return NextResponse.json({ error: 'categories is required' }, { status: 400 })
    }

    const now = new Date()
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1)

    const [byCategoryStatus, completedThisMonthRaw] = await Promise.all([
      db.task.groupBy({
        by: ['category', 'status'],
        _count: { _all: true },
        where: { category: { in: categories } },
      }),
      db.task.groupBy({
        by: ['category'],
        _count: { _all: true },
        where: {
          category: { in: categories },
          status: 'COMPLETED',
          completedAt: { gte: startOfMonth, lt: endOfMonth },
        },
      }),
    ])

    const completedThisMonth = Object.fromEntries(
      completedThisMonthRaw.map(r => [r.category, r._count._all])
    )

    // Pre-seed every requested category so cards render even when empty.
    const out = {}
    for (const cat of categories) {
      out[cat] = { total: 0, pending: 0, completed: 0, completedThisMonth: completedThisMonth[cat] || 0 }
    }
    for (const r of byCategoryStatus) {
      const cat = r.category
      if (!out[cat]) continue
      out[cat].total += r._count._all
      if (r.status === 'COMPLETED') out[cat].completed += r._count._all
      else out[cat].pending += r._count._all
    }

    return NextResponse.json({
      asOf: now.toISOString(),
      categories: out,
    })
  } catch (err) {
    console.error('GET /api/tasks/category-stats error:', err)
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 })
  }
}
