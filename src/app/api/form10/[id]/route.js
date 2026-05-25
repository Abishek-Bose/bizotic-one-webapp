import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { logGstActivitySafe } from '@/lib/gstActivity'

const ALLOWED_STATUSES = ['PENDING', 'FILED', 'APPROVED', 'REJECTED']
const DATE_FIELDS = new Set(['cancelledOn', 'dueDate', 'filedDate'])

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

    const existing = await db.form10Entry.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Entry not found' }, { status: 404 })

    const data = {}
    for (const k of ['clientName', 'firmName', 'gstNo', 'mobileNo', 'arn', 'status', 'notes', 'clientId', 'accountingClientId']) {
      if (k in body) data[k] = body[k] || null
    }
    for (const k of DATE_FIELDS) {
      if (k in body) data[k] = body[k] ? new Date(body[k]) : null
    }
    if (data.clientName === null) delete data.clientName

    const entry = await db.form10Entry.update({ where: { id }, data })

    const summary = diffSummary(existing, entry, ['status', 'cancelledOn', 'dueDate', 'filedDate', 'arn', 'gstNo', 'clientName', 'firmName', 'notes'])
    logGstActivitySafe({
      userId: user.id,
      action: 'UPDATE',
      entityType: 'Form10',
      entityId: entry.id,
      entityLabel: `Form 10 ${entry.arn || entry.gstNo || entry.clientName}`,
      clientName: entry.clientName,
      gstNo: entry.gstNo,
      details: summary || 'No-op update',
    })

    return NextResponse.json({ entry })
  } catch (err) {
    console.error('PUT /api/form10/[id] error:', err)
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 })
  }
}

export async function DELETE(_req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

    const { id } = await params
    const existing = await db.form10Entry.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Entry not found' }, { status: 404 })
    await db.form10Entry.delete({ where: { id } })

    logGstActivitySafe({
      userId: user.id,
      action: 'DELETE',
      entityType: 'Form10',
      entityId: existing.id,
      entityLabel: `Form 10 ${existing.arn || existing.gstNo || existing.clientName}`,
      clientName: existing.clientName,
      gstNo: existing.gstNo,
      details: `Deleted Form 10 entry for ${existing.clientName}${existing.gstNo ? ` (${existing.gstNo})` : ''}, status ${existing.status}.`,
    })

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('DELETE /api/form10/[id] error:', err)
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 })
  }
}
