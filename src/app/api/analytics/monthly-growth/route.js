import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// GET /api/analytics/monthly-growth?year=2026
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const year = parseInt(searchParams.get('year') || String(new Date().getFullYear()), 10)
    const fromParam = searchParams.get('from')
    const toParam = searchParams.get('to')

    let yearStart, yearEnd
    if (fromParam || toParam) {
      yearStart = fromParam ? new Date(fromParam) : new Date(year, 0, 1)
      yearEnd = toParam ? new Date(`${toParam}T23:59:59.999Z`) : new Date(year + 1, 0, 1)
    } else {
      yearStart = new Date(year, 0, 1)
      yearEnd = new Date(year + 1, 0, 1)
    }

    const [invoices, newClients] = await Promise.all([
      db.invoice.findMany({
        where: { invoiceDate: { gte: yearStart, lt: yearEnd } },
        select: { invoiceDate: true, grandTotal: true, status: true },
      }),
      db.client.findMany({
        where: { createdAt: { gte: yearStart, lt: yearEnd } },
        select: { createdAt: true },
      }),
    ])

    const buckets = MONTH_LABELS.map(month => ({
      month,
      revenue: 0,
      newCustomers: 0,
      paidCount: 0,
      totalCount: 0,
    }))

    for (const inv of invoices) {
      const m = new Date(inv.invoiceDate).getMonth()
      buckets[m].totalCount++
      if (inv.status === 'PAID') {
        buckets[m].revenue += inv.grandTotal || 0
        buckets[m].paidCount++
      }
    }
    for (const c of newClients) {
      const m = new Date(c.createdAt).getMonth()
      buckets[m].newCustomers++
    }

    const data = buckets.map((b, i) => {
      const prior = i > 0 ? buckets[i - 1].revenue : 0
      const growthPct = prior > 0
        ? Math.round(((b.revenue - prior) / prior) * 1000) / 10
        : 0
      const conversionPct = b.totalCount > 0
        ? Math.round((b.paidCount / b.totalCount) * 1000) / 10
        : 0
      return {
        month: b.month,
        revenue: b.revenue,
        newCustomers: b.newCustomers,
        growthPct,
        conversionPct,
      }
    })

    return NextResponse.json({ data, year })
  } catch (err) {
    console.error('monthly-growth error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
