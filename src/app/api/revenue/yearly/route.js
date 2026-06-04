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

    // Read both legacy Billing and new Invoice models so the chart isn't
    // empty in installations that have migrated to the new Invoice surface.
    const [legacyInvoices, newInvoices] = await Promise.all([
      db.billing.findMany({
        where: { paymentStatus: 'PAID' },
        select: { amount: true, invoiceDate: true },
      }),
      db.invoice.findMany({
        where: { status: 'PAID' },
        select: { grandTotal: true, invoiceDate: true },
      }),
    ])

    const yearlyMap = {}
    function bump(d, amount) {
      const year = new Date(d).getFullYear().toString()
      if (!yearlyMap[year]) yearlyMap[year] = { year, revenue: 0, count: 0 }
      yearlyMap[year].revenue += amount
      yearlyMap[year].count += 1
    }
    for (const inv of legacyInvoices) bump(inv.invoiceDate, inv.amount || 0)
    for (const inv of newInvoices) bump(inv.invoiceDate, inv.grandTotal || 0)

    const yearly = Object.values(yearlyMap).sort((a, b) => a.year.localeCompare(b.year))

    const totalRevenue = yearly.reduce((sum, y) => sum + y.revenue, 0)

    return NextResponse.json({ yearly, totalRevenue })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
