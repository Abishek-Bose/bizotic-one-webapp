import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'

const FILING_STATUSES = ['PENDING', 'FILED', 'OVERDUE', 'SKIPPED']
const MAX_BATCH = 1000

// POST /api/gst-filings/bulk  { ids, action: 'status'|'delete', value? }
// Org-scoped via forOrg; matches the single-row routes' auth-only gating.
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

    const { ids, action, value } = await req.json().catch(() => ({}))
    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: 'ids are required' }, { status: 400 })
    }
    if (ids.length > MAX_BATCH) {
      return NextResponse.json({ error: `Too many rows (max ${MAX_BATCH})` }, { status: 400 })
    }

    const db = forOrg(user.organizationId)
    const where = { id: { in: ids } }

    if (action === 'status') {
      if (!FILING_STATUSES.includes(value)) {
        return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
      }
      const data = { status: value }
      if (value === 'FILED') data.filedDate = new Date()
      const res = await db.gstFilingEntry.updateMany({ where, data })
      return NextResponse.json({ updated: res.count })
    }

    if (action === 'delete') {
      const res = await db.gstFilingEntry.deleteMany({ where })
      return NextResponse.json({ deleted: res.count })
    }

    if (action === 'reassign') {
      if (!value) return NextResponse.json({ error: 'value (assignee id) required' }, { status: 400 })
      const assignee = await db.user.findUnique({ where: { id: value }, select: { id: true } })
      if (!assignee) return NextResponse.json({ error: 'Invalid assignee' }, { status: 400 })
      const res = await db.gstFilingEntry.updateMany({ where, data: { assignedToId: value } })
      return NextResponse.json({ updated: res.count })
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
  } catch (err) {
    console.error('POST /api/gst-filings/bulk failed:', err)
    return NextResponse.json({ error: err?.message || 'Server error' }, { status: 500 })
  }
}
