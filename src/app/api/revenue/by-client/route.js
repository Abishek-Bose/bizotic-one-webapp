import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

// GET /api/revenue/by-client — Revenue grouped by client (Admin & BDM)
export async function GET() {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (user.role !== 'admin' && user.role !== 'bdm') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const whereClause = {}
    // BDM can only see their own clients
    if (user.role === 'bdm') {
      whereClause.bdmId = user.id
    }

    const clients = await prisma.client.findMany({
      where: whereClause,
      select: {
        id: true,
        clientName: true,
        clientShortCode: true,
        totalRevenue: true,
        bdm: { select: { id: true, name: true } },
        _count: { select: { tasks: true, invoices: true } },
        invoices: {
          select: {
            amount: true,
            paymentStatus: true
          }
        }
      },
      orderBy: { totalRevenue: 'desc' }
    })

    const clientRevenue = clients.map(client => {
      const paidAmount = client.invoices
        .filter(inv => inv.paymentStatus === 'PAID')
        .reduce((sum, inv) => sum + inv.amount, 0)

      const pendingAmount = client.invoices
        .filter(inv => inv.paymentStatus === 'PENDING')
        .reduce((sum, inv) => sum + inv.amount, 0)

      return {
        id: client.id,
        clientName: client.clientName,
        clientShortCode: client.clientShortCode,
        bdm: client.bdm,
        totalProjects: client._count.tasks,
        totalInvoices: client._count.invoices,
        totalRevenue: client.totalRevenue,
        paidAmount,
        pendingAmount
      }
    })

    const totals = {
      totalRevenue: clientRevenue.reduce((sum, c) => sum + c.totalRevenue, 0),
      totalPaid: clientRevenue.reduce((sum, c) => sum + c.paidAmount, 0),
      totalPending: clientRevenue.reduce((sum, c) => sum + c.pendingAmount, 0),
      totalClients: clientRevenue.length
    }

    return NextResponse.json({ clients: clientRevenue, totals })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
