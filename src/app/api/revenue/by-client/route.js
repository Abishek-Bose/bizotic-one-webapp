import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
// GET /api/revenue/by-client?from=&to= — Revenue grouped by client
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!isAdmin(user) && user.role !== 'bdm') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const fromParam = searchParams.get('from')
    const toParam = searchParams.get('to')

    const clientWhere = {}
    if (user.role === 'bdm') {
      clientWhere.bdmId = user.id
    }

    const invoiceWhere = {
      documentType: 'SALE_INVOICE',
      status: { notIn: ['CANCELLED'] },
    }
    if (fromParam || toParam) {
      invoiceWhere.invoiceDate = {}
      if (fromParam) invoiceWhere.invoiceDate.gte = new Date(fromParam)
      if (toParam) invoiceWhere.invoiceDate.lte = new Date(`${toParam}T23:59:59.999Z`)
    }

    const clients = await db.client.findMany({
      where: clientWhere,
      select: {
        id: true,
        clientName: true,
        clientShortCode: true,
        totalRevenue: true,
        bdm: { select: { id: true, name: true } },
        _count: { select: { tasks: true } },
        newInvoices: {
          where: invoiceWhere,
          select: {
            grandTotal: true,
            status: true,
            payments: { select: { amount: true } },
          },
        },
      },
      orderBy: { totalRevenue: 'desc' },
    })

    const clientRevenue = clients.map(client => {
      let totalInvoiced = 0
      let totalPaid = 0
      let totalOutstanding = 0

      for (const inv of client.newInvoices) {
        totalInvoiced += inv.grandTotal
        const paid = inv.payments.reduce((sum, p) => sum + p.amount, 0)
        totalPaid += paid
        totalOutstanding += inv.grandTotal - paid
      }

      return {
        clientId: client.id,
        clientName: client.clientName,
        clientShortCode: client.clientShortCode,
        bdm: client.bdm,
        totalProjects: client._count.tasks,
        totalInvoiced,
        totalPaid,
        totalOutstanding,
        legacyRevenue: client.totalRevenue,
      }
    })

    // Rank clients by their actual (computed) invoiced revenue — the Prisma
    // orderBy above sorts by the legacy stored totalRevenue field which is 0
    // for current data and can't be sorted on the derived value.
    clientRevenue.sort((a, b) => b.totalInvoiced - a.totalInvoiced)

    const totals = {
      totalInvoiced: clientRevenue.reduce((sum, c) => sum + c.totalInvoiced, 0),
      totalPaid: clientRevenue.reduce((sum, c) => sum + c.totalPaid, 0),
      totalOutstanding: clientRevenue.reduce((sum, c) => sum + c.totalOutstanding, 0),
      totalClients: clientRevenue.length,
    }

    return NextResponse.json({ clients: clientRevenue, totals })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
