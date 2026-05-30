import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser, isAdmin } from '@/lib/auth'
import { logGstActivitySafe } from '@/lib/gstActivity'
import { ALLOWED_NOTICE_ACTIONS } from '@/lib/gstNoticeActions'

export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    // Read access for any authenticated user; mutations remain admin-only.
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const action = searchParams.get('action')
    const year = searchParams.get('year')
    const search = searchParams.get('search')
    // Sprint 4 PR 2: per-client filter so the client detail panel can render
    // a "see X notices for this client" link. Accepts both CRM Client id
    // and AccountingClient id — whichever the entry was linked against.
    const clientId = searchParams.get('clientId')
    const accountingClientId = searchParams.get('accountingClientId')
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '50', 10)

    const where = {}
    if (action) where.action = action
    if (year) where.year = parseInt(year, 10)
    if (clientId) where.clientId = clientId
    if (accountingClientId) where.accountingClientId = accountingClientId
    if (search) {
      where.OR = [
        { clientName: { contains: search, mode: 'insensitive' } },
        { firmName: { contains: search, mode: 'insensitive' } },
        { gstNo: { contains: search, mode: 'insensitive' } },
        { mobileNo: { contains: search } },
        { noticeType: { contains: search, mode: 'insensitive' } },
      ]
    }

    const [entries, total] = await Promise.all([
      db.gstNoticeEntry.findMany({
        where,
        include: { client: { select: { id: true, clientName: true, clientShortCode: true } } },
        orderBy: [{ noticeDate: 'desc' }, { clientName: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.gstNoticeEntry.count({ where }),
    ])

    return NextResponse.json({ entries, total, page, limit, totalPages: Math.ceil(total / limit) })
  } catch (err) {
    console.error('GET /api/gst-notice error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    // Sprint 5 hardening: enforce the admin-only contract the file comment
    // claimed. Pre-Sprint-5 every authenticated user could create / edit /
    // delete notices, including BDM and member roles.
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const db = forOrg(user.organizationId)

    const body = await req.json()
    const {
      clientId, accountingClientId, clientName, firmName, gstNo, mobileNo,
      year, month, noticeDate, noticeType, lastReplyDate, action, actionOther, notes,
    } = body

    if (!clientName || !year) {
      return NextResponse.json({ error: 'clientName and year are required' }, { status: 400 })
    }
    if (action && !ALLOWED_NOTICE_ACTIONS.includes(action)) {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }

    const entry = await db.gstNoticeEntry.create({
      data: {
        clientId: clientId || null,
        accountingClientId: accountingClientId || null,
        clientName,
        firmName: firmName || null,
        gstNo: gstNo || null,
        mobileNo: mobileNo || null,
        year: parseInt(year, 10),
        month: month || null,
        noticeDate: noticeDate ? new Date(noticeDate) : null,
        noticeType: noticeType || null,
        lastReplyDate: lastReplyDate ? new Date(lastReplyDate) : null,
        action: action || 'NOTICE',
        actionOther: action === 'OTHER' ? (actionOther || null) : null,
        notes: notes || null,
      },
    })

    logGstActivitySafe({
      userId: user.id,
      action: 'CREATE',
      entityType: 'GstNoticeEntry',
      entityId: entry.id,
      entityLabel: `GST Notice ${entry.year}${entry.month ? `/${entry.month}` : ''} for ${entry.clientName}`,
      clientName: entry.clientName,
      gstNo: entry.gstNo,
      details: `Created GST notice entry for ${entry.clientName}${entry.gstNo ? ` (${entry.gstNo})` : ''}, action ${entry.action}, year ${entry.year}.`,
    })

    return NextResponse.json({ entry }, { status: 201 })
  } catch (err) {
    console.error('POST /api/gst-notice error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
