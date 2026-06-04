import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
// GET /api/revenue/weekly — Weekly revenue summary (Admin & BDM)
export async function GET() {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!isAdmin(user) && user.role !== 'bdm') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    // Get paid invoices from the last 12 weeks. Read from BOTH legacy Billing
    // and the new Invoice model so installations that have migrated to Invoice
    // don't see an empty chart.
    const twelveWeeksAgo = new Date()
    twelveWeeksAgo.setDate(twelveWeeksAgo.getDate() - 84)

    const legacyWhere = {
      paymentStatus: 'PAID',
      invoiceDate: { gte: twelveWeeksAgo },
    }
    const newWhere = {
      status: 'PAID',
      invoiceDate: { gte: twelveWeeksAgo },
    }
    if (user.role === 'bdm') {
      legacyWhere.task = { assignedById: user.id }
      newWhere.createdById = user.id
    }

    const [legacyInvoices, newInvoices] = await Promise.all([
      db.billing.findMany({
        where: legacyWhere,
        select: { amount: true, invoiceDate: true },
        orderBy: { invoiceDate: 'asc' },
      }),
      db.invoice.findMany({
        where: newWhere,
        select: { grandTotal: true, invoiceDate: true },
        orderBy: { invoiceDate: 'asc' },
      }),
    ])

    function weekKeyFor(d) {
      const date = new Date(d)
      const day = date.getDay()
      const diff = date.getDate() - day + (day === 0 ? -6 : 1) // Monday
      const monday = new Date(date)
      monday.setDate(diff)
      return monday.toISOString().split('T')[0]
    }

    const weeklyMap = {}
    function bump(weekKey, amount) {
      if (!weeklyMap[weekKey]) weeklyMap[weekKey] = { week: weekKey, revenue: 0, count: 0 }
      weeklyMap[weekKey].revenue += amount
      weeklyMap[weekKey].count += 1
    }
    for (const inv of legacyInvoices) bump(weekKeyFor(inv.invoiceDate), inv.amount || 0)
    for (const inv of newInvoices) bump(weekKeyFor(inv.invoiceDate), inv.grandTotal || 0)

    const weekly = Object.values(weeklyMap).sort((a, b) => a.week.localeCompare(b.week))

    const totalRevenue = weekly.reduce((sum, w) => sum + w.revenue, 0)

    return NextResponse.json({ weekly, totalRevenue })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
