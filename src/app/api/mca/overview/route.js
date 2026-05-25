import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'

const MCA_CATEGORIES = [
  'Company Incorporation Forms',
  'Director & KYC Forms',
  'Annual Filing Forms',
  'Charge & Loan Related',
  'Share & Capital Related',
  'LLP Forms',
  'Closure / Strike Off',
  'Event Based Forms',
]

// GET /api/mca/overview
// Aggregates MCA task workload for the /admin/mca overview page.
// Per-category breakdown of pending / filled + a "filed this month" rollup
// based on `mcaFiledAt`. Mirrors /api/gst/overview's shape so the UI can
// reuse the same card design.
export async function GET() {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

    const now = new Date()
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1)

    // Group every MCA task by (category, mcaStatus). One round-trip.
    const byCategoryStatus = await db.task.groupBy({
      by: ['category', 'mcaStatus'],
      _count: { _all: true },
      where: { category: { in: MCA_CATEGORIES } },
    })

    // "Filed this month" = rows whose status is FILLED and mcaFiledAt is in
    // the current month. Tracked separately so it doesn't double-count with
    // older FILLED rows.
    const filedThisMonthRaw = await db.task.groupBy({
      by: ['category'],
      _count: { _all: true },
      where: {
        category: { in: MCA_CATEGORIES },
        mcaStatus: 'FILLED',
        mcaFiledAt: { gte: startOfMonth, lt: endOfMonth },
      },
    })
    const filedThisMonth = Object.fromEntries(
      filedThisMonthRaw.map(r => [r.category, r._count._all])
    )

    // Pivot the group result into { category: { pending, filled, total, filedThisMonth } }.
    const categories = {}
    for (const cat of MCA_CATEGORIES) {
      categories[cat] = { pending: 0, filled: 0, total: 0, filedThisMonth: filedThisMonth[cat] || 0 }
    }
    for (const r of byCategoryStatus) {
      const cat = r.category
      if (!categories[cat]) continue
      const bucket = r.mcaStatus === 'FILLED' ? 'filled' : 'pending'
      categories[cat][bucket] += r._count._all
      categories[cat].total += r._count._all
    }

    return NextResponse.json({
      asOf: now.toISOString(),
      categories,
    })
  } catch (err) {
    console.error('GET /api/mca/overview error:', err)
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 })
  }
}
