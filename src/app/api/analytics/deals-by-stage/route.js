import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
const STAGES = ['PROSPECTING', 'QUALIFICATION', 'PROPOSAL', 'NEGOTIATION', 'CLOSING', 'WON', 'LOST']

// GET /api/analytics/deals-by-stage?pipeline=
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const pipeline = searchParams.get('pipeline')
    const from = searchParams.get('from')
    const to = searchParams.get('to')

    const where = {}
    if (pipeline) where.pipeline = pipeline.toUpperCase()
    if (from || to) {
      where.createdAt = {}
      if (from) where.createdAt.gte = new Date(from)
      if (to) where.createdAt.lte = new Date(`${to}T23:59:59.999Z`)
    }

    const deals = await db.deal.findMany({
      where,
      select: { stage: true, value: true },
    })

    const data = STAGES.map(stage => ({
      stage,
      count: deals.filter(d => d.stage === stage).length,
      value: deals.filter(d => d.stage === stage).reduce((s, d) => s + (d.value || 0), 0),
    }))

    return NextResponse.json({ data })
  } catch (err) {
    console.error('deals-by-stage error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
