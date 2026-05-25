import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { logGstActivitySafe } from '@/lib/gstActivity'

const ALLOWED_STATUSES = ['PENDING', 'ARN_GENERATED', 'APPROVED', 'REJECTED', 'CLARIFICATION_SOUGHT']

const DATE_FIELDS = new Set(['applicationDate', 'approvalDate', 'rejectionDate'])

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

    const existing = await db.gstRegistrationEntry.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Entry not found' }, { status: 404 })

    const data = {}
    for (const k of ['clientName', 'firmName', 'mobileNo', 'email', 'arn', 'gstNo', 'principalPlace', 'businessType', 'state', 'status', 'notes', 'clientId', 'accountingClientId']) {
      if (k in body) data[k] = body[k] || null
    }
    for (const k of DATE_FIELDS) {
      if (k in body) data[k] = body[k] ? new Date(body[k]) : null
    }
    if (data.clientName === null) delete data.clientName  // never null clientName

    const entry = await db.gstRegistrationEntry.update({ where: { id }, data })

    const summary = diffSummary(existing, entry, ['status', 'applicationDate', 'approvalDate', 'rejectionDate', 'arn', 'gstNo', 'clientName', 'firmName', 'state', 'notes'])
    logGstActivitySafe({
      userId: user.id,
      action: 'UPDATE',
      entityType: 'GstRegistration',
      entityId: entry.id,
      entityLabel: `GST Registration ${entry.arn || entry.gstNo || entry.clientName}`,
      clientName: entry.clientName,
      gstNo: entry.gstNo,
      details: summary || 'No-op update',
    })

    return NextResponse.json({ entry })
  } catch (err) {
    console.error('PUT /api/gst-registrations/[id] error:', err)
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 })
  }
}

export async function DELETE(_req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

    const { id } = await params
    const existing = await db.gstRegistrationEntry.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Entry not found' }, { status: 404 })
    await db.gstRegistrationEntry.delete({ where: { id } })

    logGstActivitySafe({
      userId: user.id,
      action: 'DELETE',
      entityType: 'GstRegistration',
      entityId: existing.id,
      entityLabel: `GST Registration ${existing.arn || existing.gstNo || existing.clientName}`,
      clientName: existing.clientName,
      gstNo: existing.gstNo,
      details: `Deleted GST registration entry for ${existing.clientName}${existing.arn ? `, ARN ${existing.arn}` : ''}${existing.gstNo ? `, GSTIN ${existing.gstNo}` : ''}`,
    })

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('DELETE /api/gst-registrations/[id] error:', err)
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 })
  }
}
