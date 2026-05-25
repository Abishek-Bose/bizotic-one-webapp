import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
// GET /api/analytics/retention?days=90
// Retention = clients created > N days ago that have ANY task/invoice/payment activity within the last N days
// Churn   = clients created > N days ago with no activity in the last N days
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const days = parseInt(searchParams.get('days') || '90', 10)
    const fromParam = searchParams.get('from')
    const toParam = searchParams.get('to')

    let cutoff, until
    if (fromParam || toParam) {
      cutoff = fromParam ? new Date(fromParam) : new Date(0)
      until = toParam ? new Date(`${toParam}T23:59:59.999Z`) : new Date()
    } else {
      cutoff = new Date()
      cutoff.setDate(cutoff.getDate() - days)
      until = new Date()
    }

    const oldClients = await db.client.findMany({
      where: { createdAt: { lt: cutoff } },
      select: {
        id: true,
        tasks: { where: { createdAt: { gte: cutoff, lte: until } }, select: { id: true }, take: 1 },
        newInvoices: { where: { invoiceDate: { gte: cutoff, lte: until } }, select: { id: true }, take: 1 },
        payments: { where: { paidAt: { gte: cutoff, lte: until } }, select: { id: true }, take: 1 },
      },
    })

    let retained = 0
    let churned = 0
    for (const c of oldClients) {
      const hasActivity = c.tasks.length > 0 || c.newInvoices.length > 0 || c.payments.length > 0
      if (hasActivity) retained++
      else churned++
    }

    const total = retained + churned
    const retentionPct = total > 0 ? Math.round((retained / total) * 1000) / 10 : 0
    const churnPct = total > 0 ? Math.round((churned / total) * 1000) / 10 : 0

    return NextResponse.json({ data: { retained, churned, retentionPct, churnPct, days, total } })
  } catch (err) {
    console.error('retention error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
