import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
const STATUSES = ['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'CONVERTED', 'LOST']

// GET /api/analytics/leads-by-stage
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const from = searchParams.get('from')
    const to = searchParams.get('to')

    const where = {}
    if (from || to) {
      where.createdAt = {}
      if (from) where.createdAt.gte = new Date(from)
      if (to) where.createdAt.lte = new Date(`${to}T23:59:59.999Z`)
    }

    const leads = await db.lead.findMany({ where, select: { status: true } })

    const data = STATUSES.map(status => ({
      status,
      count: leads.filter(l => l.status === status).length,
    }))

    return NextResponse.json({ data })
  } catch (err) {
    console.error('leads-by-stage error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
