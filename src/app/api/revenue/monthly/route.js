import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

// GET /api/revenue/monthly — Monthly revenue summary (Admin & BDM)
export async function GET() {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (user.role !== 'admin' && user.role !== 'bdm') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Get paid invoices from the last 12 months
    const twelveMonthsAgo = new Date()
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12)

    const whereClause = {
      paymentStatus: 'PAID',
      invoiceDate: { gte: twelveMonthsAgo }
    }

    // BDM can only see revenue from their own tasks
    if (user.role === 'bdm') {
      whereClause.task = { assignedById: user.id }
    }

    const invoices = await prisma.billing.findMany({
      where: whereClause,
      select: {
        amount: true,
        invoiceDate: true
      },
      orderBy: { invoiceDate: 'asc' }
    })

    // Group by month
    const monthlyMap = {}
    for (const inv of invoices) {
      const date = new Date(inv.invoiceDate)
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`

      if (!monthlyMap[monthKey]) {
        monthlyMap[monthKey] = { month: monthKey, revenue: 0, count: 0 }
      }
      monthlyMap[monthKey].revenue += inv.amount
      monthlyMap[monthKey].count += 1
    }

    const monthly = Object.values(monthlyMap).sort((a, b) => a.month.localeCompare(b.month))

    const totalRevenue = invoices.reduce((sum, inv) => sum + inv.amount, 0)

    return NextResponse.json({ monthly, totalRevenue })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
