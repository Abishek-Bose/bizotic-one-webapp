import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { logGstActivitySafe } from '@/lib/gstActivity'

const ALLOWED_STATUSES = ['REQUESTED', 'ARN_GENERATED', 'CANCELLED', 'REJECTED', 'REVOKED']
const DATE_FIELDS = new Set(['requestDate', 'effectiveDate', 'revokedDate'])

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

export async function PUT(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

    const { id } = await params
    const body = await req.json()
    if (body.status && !ALLOWED_STATUSES.includes(body.status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
    }

    const existing = await db.gstCancelEntry.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Entry not found' }, { status: 404 })

    const data = {}
    for (const k of ['clientName', 'firmName', 'gstNo', 'mobileNo', 'arn', 'reason', 'status', 'notes', 'clientId', 'accountingClientId']) {
      if (k in body) data[k] = body[k] || null
    }
    for (const k of DATE_FIELDS) {
      if (k in body) data[k] = body[k] ? new Date(body[k]) : null
    }
    if (data.clientName === null) delete data.clientName

    const entry = await db.gstCancelEntry.update({ where: { id }, data })

    const summary = diffSummary(existing, entry, ['status', 'requestDate', 'effectiveDate', 'revokedDate', 'arn', 'reason', 'gstNo', 'clientName', 'firmName', 'notes'])
    logGstActivitySafe({
      userId: user.id,
      action: 'UPDATE',
      entityType: 'GstCancel',
      entityId: entry.id,
      entityLabel: `GST Cancel ${entry.arn || entry.gstNo || entry.clientName}`,
      clientName: entry.clientName,
      gstNo: entry.gstNo,
      details: summary || 'No-op update',
    })

    return NextResponse.json({ entry })
  } catch (err) {
    console.error('PUT /api/gst-cancels/[id] error:', err)
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 })
  }
}

export async function DELETE(_req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

    const { id } = await params
    const existing = await db.gstCancelEntry.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Entry not found' }, { status: 404 })
    await db.gstCancelEntry.delete({ where: { id } })

    logGstActivitySafe({
      userId: user.id,
      action: 'DELETE',
      entityType: 'GstCancel',
      entityId: existing.id,
      entityLabel: `GST Cancel ${existing.arn || existing.gstNo || existing.clientName}`,
      clientName: existing.clientName,
      gstNo: existing.gstNo,
      details: `Deleted GST cancellation entry for ${existing.clientName}${existing.gstNo ? ` (${existing.gstNo})` : ''}, status ${existing.status}.`,
    })

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('DELETE /api/gst-cancels/[id] error:', err)
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 })
  }
}
