import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

// GET /api/revenue/weekly — Weekly revenue summary (Admin only)
export async function GET() {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (user.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Get paid invoices from the last 12 weeks
    const twelveWeeksAgo = new Date()
    twelveWeeksAgo.setDate(twelveWeeksAgo.getDate() - 84)

    const invoices = await prisma.billing.findMany({
      where: {
        paymentStatus: 'PAID',
        invoiceDate: { gte: twelveWeeksAgo }
      },
      select: {
        amount: true,
        invoiceDate: true
      },
      orderBy: { invoiceDate: 'asc' }
    })

    // Group by week
    const weeklyMap = {}
    for (const inv of invoices) {
      const date = new Date(inv.invoiceDate)
      // Get Monday of that week
      const day = date.getDay()
      const diff = date.getDate() - day + (day === 0 ? -6 : 1)
      const monday = new Date(date)
      monday.setDate(diff)
      const weekKey = monday.toISOString().split('T')[0]

      if (!weeklyMap[weekKey]) {
        weeklyMap[weekKey] = { week: weekKey, revenue: 0, count: 0 }
      }
      weeklyMap[weekKey].revenue += inv.amount
      weeklyMap[weekKey].count += 1
    }

    const weekly = Object.values(weeklyMap).sort((a, b) => a.week.localeCompare(b.week))

    const totalRevenue = invoices.reduce((sum, inv) => sum + inv.amount, 0)

    return NextResponse.json({ weekly, totalRevenue })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
