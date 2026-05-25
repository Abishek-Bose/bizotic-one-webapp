import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// GET /api/analytics/revenue-vs-expense?year=2026
// Returns 12-month array of { month, revenue, expense } for the given calendar year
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

    const [paidInvoices, expenses] = await Promise.all([
      db.invoice.findMany({
        where: {
          status: 'PAID',
          invoiceDate: { gte: yearStart, lt: yearEnd },
        },
        select: { invoiceDate: true, grandTotal: true },
      }),
      db.expense.findMany({
        where: { date: { gte: yearStart, lt: yearEnd } },
        select: { date: true, amount: true },
      }),
    ])

    const buckets = MONTH_LABELS.map(month => ({ month, revenue: 0, expense: 0 }))

    for (const inv of paidInvoices) {
      const m = new Date(inv.invoiceDate).getMonth()
      buckets[m].revenue += inv.grandTotal || 0
    }
    for (const ex of expenses) {
      const m = new Date(ex.date).getMonth()
      buckets[m].expense += ex.amount || 0
    }

    return NextResponse.json({ data: buckets, year })
  } catch (err) {
    console.error('revenue-vs-expense error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
