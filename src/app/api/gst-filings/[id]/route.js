import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { logGstActivitySafe } from '@/lib/gstActivity'
import { notifyPortal } from '@/lib/portalNotify'

const ALLOWED_STATUSES = ['PENDING', 'FILED', 'OVERDUE', 'SKIPPED']

function diffSummary(prev, next, fields) {
  const changes = []
  for (const f of fields) {
    const a = prev?.[f]
    const b = next?.[f]
    const aStr = a instanceof Date ? a.toISOString() : (a == null ? '' : String(a))
    const bStr = b instanceof Date ? b.toISOString() : (b == null ? '' : String(b))
    if (aStr !== bStr) changes.push(`${f}: "${aStr}" → "${bStr}"`)
  }
  return changes.join('; ')
}

export async function GET(_req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)
    const { id } = await params
    const filing = await db.gstFilingEntry.findUnique({
      where: { id },
      include: { client: { select: { id: true, clientName: true, clientShortCode: true } } },
    })
    if (!filing) return NextResponse.json({ error: 'Filing not found' }, { status: 404 })
    return NextResponse.json({ filing })
  } catch (err) {
    console.error('GET /api/gst-filings/[id] error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

export async function PUT(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

    const { id } = await params
    const body = await req.json()
    const existing = await db.gstFilingEntry.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Filing not found' }, { status: 404 })

    if (body.status && !ALLOWED_STATUSES.includes(body.status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
    }

    const data = {}
    if (body.clientId !== undefined) data.clientId = body.clientId || null
    if (body.accountingClientId !== undefined) data.accountingClientId = body.accountingClientId || null
    if (body.clientName !== undefined) data.clientName = body.clientName
    if (body.firmName !== undefined) data.firmName = body.firmName || null
    if (body.gstNo !== undefined) data.gstNo = body.gstNo || null
    if (body.mobileNo !== undefined) data.mobileNo = body.mobileNo || null
    if (body.month !== undefined) {
      const [yyyy, mm] = body.month.split('-').map(Number)
      data.month = new Date(yyyy, mm - 1, 1)
    }
    if (body.dueDate !== undefined) data.dueDate = new Date(body.dueDate)
    if (body.status !== undefined) {
      data.status = body.status
      // Auto-set filedDate when transitioning into FILED
      if (body.status === 'FILED' && existing.status !== 'FILED' && body.filedDate === undefined) {
        data.filedDate = new Date()
      }
    }
    if (body.filedDate !== undefined) data.filedDate = body.filedDate ? new Date(body.filedDate) : null
    if (body.notes !== undefined) data.notes = body.notes || null
    if (body.assignedToId !== undefined) {
      if (body.assignedToId) {
        // Validate the assignee belongs to this org.
        const assignee = await db.user.findUnique({ where: { id: body.assignedToId }, select: { id: true } })
        if (!assignee) return NextResponse.json({ error: 'Invalid assignee' }, { status: 400 })
        data.assignedToId = body.assignedToId
      } else {
        data.assignedToId = null
      }
    }

    const filing = await db.gstFilingEntry.update({ where: { id }, data })

    const summary = diffSummary(existing, filing, ['status', 'filedDate', 'dueDate', 'clientName', 'firmName', 'gstNo', 'mobileNo', 'notes'])
    logGstActivitySafe({
      userId: user.id,
      action: 'UPDATE',
      entityType: 'GstFilingEntry',
      entityId: filing.id,
      entityLabel: `${filing.filingType} ${filing.month?.toISOString().slice(0, 7)}`,
      clientName: filing.clientName,
      gstNo: filing.gstNo,
      details: summary || 'No-op update',
    })

    // Notify the client's portal on high-signal status transitions (feed-only).
    if (filing.clientId && existing.status !== filing.status && (filing.status === 'FILED' || filing.status === 'OVERDUE')) {
      const period = filing.month?.toISOString().slice(0, 7) || ''
      await notifyPortal({
        organizationId: user.organizationId,
        clientId: filing.clientId,
        type: filing.status === 'FILED' ? 'filing_filed' : 'filing_overdue',
        title: filing.status === 'FILED' ? `${filing.filingType} filed` : `${filing.filingType} overdue`,
        body: `${filing.filingType} for ${period}`,
      })
    }

    return NextResponse.json({ filing })
  } catch (err) {
    console.error('PUT /api/gst-filings/[id] error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

export async function DELETE(_req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

    const { id } = await params
    const existing = await db.gstFilingEntry.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Filing not found' }, { status: 404 })
    await db.gstFilingEntry.delete({ where: { id } })

    logGstActivitySafe({
      userId: user.id,
      action: 'DELETE',
      entityType: 'GstFilingEntry',
      entityId: existing.id,
      entityLabel: `${existing.filingType} ${existing.month?.toISOString().slice(0, 7)}`,
      clientName: existing.clientName,
      gstNo: existing.gstNo,
      details: `Deleted ${existing.filingType} for ${existing.clientName}${existing.gstNo ? ` (${existing.gstNo})` : ''}`,
    })

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('DELETE /api/gst-filings/[id] error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
