import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser, isAdmin } from '@/lib/auth'
import { logGstActivitySafe } from '@/lib/gstActivity'
import { ALLOWED_NOTICE_ACTIONS } from '@/lib/gstNoticeActions'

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
    const entry = await db.gstNoticeEntry.findUnique({
      where: { id },
      include: { client: { select: { id: true, clientName: true, clientShortCode: true } } },
    })
    if (!entry) return NextResponse.json({ error: 'Entry not found' }, { status: 404 })
    return NextResponse.json({ entry })
  } catch (err) {
    console.error('GET /api/gst-notice/[id] error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

export async function PUT(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const db = forOrg(user.organizationId)

    const { id } = await params
    const body = await req.json()
    const existing = await db.gstNoticeEntry.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Entry not found' }, { status: 404 })

    if (body.action && !ALLOWED_NOTICE_ACTIONS.includes(body.action)) {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }

    const data = {}
    if (body.clientId !== undefined) data.clientId = body.clientId || null
    if (body.accountingClientId !== undefined) data.accountingClientId = body.accountingClientId || null
    if (body.clientName !== undefined) data.clientName = body.clientName
    if (body.firmName !== undefined) data.firmName = body.firmName || null
    if (body.gstNo !== undefined) data.gstNo = body.gstNo || null
    if (body.mobileNo !== undefined) data.mobileNo = body.mobileNo || null
    if (body.year !== undefined) data.year = parseInt(body.year, 10)
    if (body.month !== undefined) data.month = body.month || null
    if (body.noticeDate !== undefined) data.noticeDate = body.noticeDate ? new Date(body.noticeDate) : null
    if (body.noticeType !== undefined) data.noticeType = body.noticeType || null
    if (body.lastReplyDate !== undefined) data.lastReplyDate = body.lastReplyDate ? new Date(body.lastReplyDate) : null
    if (body.action !== undefined) {
      data.action = body.action
      data.actionOther = body.action === 'OTHER' ? (body.actionOther || null) : null
    } else if (body.actionOther !== undefined) {
      data.actionOther = existing.action === 'OTHER' ? (body.actionOther || null) : null
    }
    if (body.notes !== undefined) data.notes = body.notes || null

    const entry = await db.gstNoticeEntry.update({ where: { id }, data })

    const summary = diffSummary(existing, entry, ['action', 'actionOther', 'noticeDate', 'lastReplyDate', 'year', 'month', 'noticeType', 'clientName', 'gstNo', 'notes'])
    logGstActivitySafe({
      userId: user.id,
      action: 'UPDATE',
      entityType: 'GstNoticeEntry',
      entityId: entry.id,
      entityLabel: `GST Notice ${entry.year}${entry.month ? `/${entry.month}` : ''} for ${entry.clientName}`,
      clientName: entry.clientName,
      gstNo: entry.gstNo,
      details: summary || 'No-op update',
    })

    return NextResponse.json({ entry })
  } catch (err) {
    console.error('PUT /api/gst-notice/[id] error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

export async function DELETE(_req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const db = forOrg(user.organizationId)

    const { id } = await params
    const existing = await db.gstNoticeEntry.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Entry not found' }, { status: 404 })
    await db.gstNoticeEntry.delete({ where: { id } })

    logGstActivitySafe({
      userId: user.id,
      action: 'DELETE',
      entityType: 'GstNoticeEntry',
      entityId: existing.id,
      entityLabel: `GST Notice ${existing.year}${existing.month ? `/${existing.month}` : ''} for ${existing.clientName}`,
      clientName: existing.clientName,
      gstNo: existing.gstNo,
      details: `Deleted GST notice entry for ${existing.clientName}${existing.gstNo ? ` (${existing.gstNo})` : ''}, action ${existing.action}.`,
    })

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('DELETE /api/gst-notice/[id] error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
