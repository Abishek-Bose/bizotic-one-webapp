import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

// GET /api/revenue/monthly — Monthly revenue breakdown for current FY
export async function GET() {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (user.role !== 'admin' && user.role !== 'bdm') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Current financial year (Apr-Mar)
    const now = new Date()
    const fyStart = now.getMonth() >= 3
      ? new Date(now.getFullYear(), 3, 1)
      : new Date(now.getFullYear() - 1, 3, 1)

    const where = {
      documentType: 'SALE_INVOICE',
      status: { notIn: ['CANCELLED'] },
      invoiceDate: { gte: fyStart },
    }

    // BDM sees only own invoices
    if (user.role === 'bdm') {
      where.createdById = user.id
    }

    const invoices = await prisma.invoice.findMany({
      where,
      select: { invoiceDate: true, grandTotal: true, status: true },
    })

    // Build 12-month grid
    const months = {}
    for (let m = 0; m < 12; m++) {
      const monthDate = new Date(fyStart)
      monthDate.setMonth(fyStart.getMonth() + m)
      const key = `${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, '0')}`
      months[key] = { month: key, totalInvoiced: 0, totalPaid: 0, totalOverdue: 0 }
    }

    for (const inv of invoices) {
      const d = new Date(inv.invoiceDate)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      if (!months[key]) continue
      months[key].totalInvoiced += inv.grandTotal
      if (inv.status === 'PAID') months[key].totalPaid += inv.grandTotal
      if (inv.status === 'OVERDUE') months[key].totalOverdue += inv.grandTotal
    }

    // Also include legacy billing data
    const legacyWhere = { invoiceDate: { gte: fyStart } }
    if (user.role === 'bdm') {
      legacyWhere.task = { assignedById: user.id }
    }

    const legacyInvoices = await prisma.billing.findMany({
      where: legacyWhere,
      select: { amount: true, invoiceDate: true, paymentStatus: true },
    })

    for (const inv of legacyInvoices) {
      if (!inv.invoiceDate) continue
      const d = new Date(inv.invoiceDate)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      if (!months[key]) continue
      months[key].totalInvoiced += inv.amount
      if (inv.paymentStatus === 'PAID') months[key].totalPaid += inv.amount
    }

    const totalRevenue = Object.values(months).reduce((sum, m) => sum + m.totalInvoiced, 0)

    return NextResponse.json({ months: Object.values(months), totalRevenue })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
