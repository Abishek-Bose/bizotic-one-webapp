import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { logGstActivitySafe } from '@/lib/gstActivity'
const ALLOWED_STATUSES = ['SUSPEND', 'BY_DEPARTMENT']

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
    const entry = await db.gstSuspendEntry.findUnique({
      where: { id },
      include: { client: { select: { id: true, clientName: true, clientShortCode: true } } },
    })
    if (!entry) return NextResponse.json({ error: 'Entry not found' }, { status: 404 })
    return NextResponse.json({ entry })
  } catch (err) {
    console.error('GET /api/gst-suspend/[id] error:', err)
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
    const existing = await db.gstSuspendEntry.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Entry not found' }, { status: 404 })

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
    if (body.date !== undefined) data.date = new Date(body.date)
    if (body.suspendedDate !== undefined) data.suspendedDate = body.suspendedDate ? new Date(body.suspendedDate) : null
    if (body.status !== undefined) data.status = body.status
    if (body.notes !== undefined) data.notes = body.notes || null

    const entry = await db.gstSuspendEntry.update({ where: { id }, data })

    const summary = diffSummary(existing, entry, ['status', 'date', 'suspendedDate', 'clientName', 'firmName', 'gstNo', 'mobileNo', 'notes'])
    logGstActivitySafe({
      userId: user.id,
      action: 'UPDATE',
      entityType: 'GstSuspendEntry',
      entityId: entry.id,
      entityLabel: `GST Suspend (${entry.status}) for ${entry.clientName}`,
      clientName: entry.clientName,
      gstNo: entry.gstNo,
      details: summary || 'No-op update',
    })

    return NextResponse.json({ entry })
  } catch (err) {
    console.error('PUT /api/gst-suspend/[id] error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

export async function DELETE(_req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

    const { id } = await params
    const existing = await db.gstSuspendEntry.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Entry not found' }, { status: 404 })
    await db.gstSuspendEntry.delete({ where: { id } })

    logGstActivitySafe({
      userId: user.id,
      action: 'DELETE',
      entityType: 'GstSuspendEntry',
      entityId: existing.id,
      entityLabel: `GST Suspend (${existing.status}) for ${existing.clientName}`,
      clientName: existing.clientName,
      gstNo: existing.gstNo,
      details: `Deleted GST suspend entry for ${existing.clientName}${existing.gstNo ? ` (${existing.gstNo})` : ''}`,
    })

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('DELETE /api/gst-suspend/[id] error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
