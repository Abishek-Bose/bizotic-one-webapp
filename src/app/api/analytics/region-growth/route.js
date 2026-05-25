import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
// GET /api/analytics/region-growth?from=&to=
// Returns top 10 states by client count, with per-state revenue (sum of paid invoices)
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const fromParam = searchParams.get('from')
    const toParam = searchParams.get('to')

    const clientWhere = {}
    const invoiceWhere = { status: 'PAID' }
    if (fromParam || toParam) {
      const range = {}
      if (fromParam) range.gte = new Date(fromParam)
      if (toParam) range.lte = new Date(`${toParam}T23:59:59.999Z`)
      clientWhere.createdAt = range
      invoiceWhere.invoiceDate = range
    }

    const clients = await db.client.findMany({
      where: clientWhere,
      select: {
        state: true,
        newInvoices: {
          where: invoiceWhere,
          select: { grandTotal: true },
        },
      },
    })

    const grouped = {}
    for (const c of clients) {
      const key = c.state || 'Unknown'
      if (!grouped[key]) grouped[key] = { state: key, clientCount: 0, revenue: 0 }
      grouped[key].clientCount++
      grouped[key].revenue += c.newInvoices.reduce((s, i) => s + (i.grandTotal || 0), 0)
    }

    const data = Object.values(grouped)
      .sort((a, b) => b.clientCount - a.clientCount)
      .slice(0, 10)

    return NextResponse.json({ data })
  } catch (err) {
    console.error('region-growth error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
