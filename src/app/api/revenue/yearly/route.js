import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
// GET /api/revenue/yearly — Yearly revenue summary (Admin only)
export async function GET() {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!isAdmin(user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const invoices = await db.billing.findMany({
      where: { paymentStatus: 'PAID' },
      select: {
        amount: true,
        invoiceDate: true
      },
      orderBy: { invoiceDate: 'asc' }
    })

    // Group by year
    const yearlyMap = {}
    for (const inv of invoices) {
      const year = new Date(inv.invoiceDate).getFullYear().toString()

      if (!yearlyMap[year]) {
        yearlyMap[year] = { year, revenue: 0, count: 0 }
      }
      yearlyMap[year].revenue += inv.amount
      yearlyMap[year].count += 1
    }

    const yearly = Object.values(yearlyMap).sort((a, b) => a.year.localeCompare(b.year))

    const totalRevenue = invoices.reduce((sum, inv) => sum + inv.amount, 0)

    return NextResponse.json({ yearly, totalRevenue })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
