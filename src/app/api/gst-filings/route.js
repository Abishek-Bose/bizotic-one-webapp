import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { logGstActivitySafe } from '@/lib/gstActivity'
const ALLOWED_TYPES = ['GSTR1', 'GSTR1_QRMP', 'GSTR3B', 'GSTR3B_QRMP', 'GST_COMPOSITION', 'GSTR9', 'GSTR9C', 'TDS_GST']
const ALLOWED_STATUSES = ['PENDING', 'FILED', 'OVERDUE', 'SKIPPED']

// GET /api/gst-filings?type=&month=&status=&search=&page=&limit=
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    // Read access for any authenticated user; mutations remain admin-only.
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const type = searchParams.get('type')
    const month = searchParams.get('month') // "YYYY-MM"
    const status = searchParams.get('status')
    const search = searchParams.get('search')
    const accountingOnly = searchParams.get('accountingOnly') === 'true'
    const assignedToId = searchParams.get('assignedToId')
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '50', 10)

    const where = {}
    if (type) {
      // Accept either a single type or comma-separated list (e.g. "GSTR1,GSTR1_QRMP")
      const types = type.split(',').map(s => s.trim()).filter(Boolean)
      const valid = types.filter(t => ALLOWED_TYPES.includes(t))
      if (valid.length === 0) {
        return NextResponse.json({ error: 'Invalid type filter' }, { status: 400 })
      }
      where.filingType = valid.length === 1 ? valid[0] : { in: valid }
    }
    if (status) where.status = status
    if (accountingOnly) where.accountingClientId = { not: null }
    if (assignedToId) where.assignedToId = assignedToId === 'unassigned' ? null : assignedToId
    if (month) {
      const [yyyy, mm] = month.split('-').map(Number)
      const start = new Date(yyyy, mm - 1, 1)
      const end = new Date(yyyy, mm, 1)
      where.month = { gte: start, lt: end }
    }
    if (search) {
      where.OR = [
        { clientName: { contains: search, mode: 'insensitive' } },
        { firmName: { contains: search, mode: 'insensitive' } },
        { gstNo: { contains: search, mode: 'insensitive' } },
        { mobileNo: { contains: search } },
      ]
    }

    const [filings, total] = await Promise.all([
      db.gstFilingEntry.findMany({
        where,
        include: {
          client: { select: { id: true, clientName: true, clientShortCode: true, bdm: { select: { id: true, name: true } } } },
          accountingClient: { select: { id: true, clientName: true, bdm: { select: { id: true, name: true } } } },
          assignedTo: { select: { id: true, name: true } },
        },
        orderBy: [{ dueDate: 'asc' }, { clientName: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.gstFilingEntry.count({ where }),
    ])

    return NextResponse.json({ filings, total, page, limit, totalPages: Math.ceil(total / limit) })
  } catch (err) {
    console.error('GET /api/gst-filings error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// POST /api/gst-filings — create one entry
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

    const body = await req.json()
    const { filingType, clientId, accountingClientId, clientName, firmName, gstNo, mobileNo, month, dueDate, status, filedDate, notes } = body

    if (!filingType || !clientName || !month || !dueDate) {
      return NextResponse.json({ error: 'filingType, clientName, month, and dueDate are required' }, { status: 400 })
    }
    if (!ALLOWED_TYPES.includes(filingType)) {
      return NextResponse.json({ error: 'Invalid filingType' }, { status: 400 })
    }
    if (status && !ALLOWED_STATUSES.includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
    }

    // month: "YYYY-MM" → first day of that month
    const [yyyy, mm] = month.split('-').map(Number)
    const monthDate = new Date(yyyy, mm - 1, 1)

    const filing = await db.gstFilingEntry.create({
      data: {
        filingType,
        clientId: clientId || null,
        accountingClientId: accountingClientId || null,
        clientName,
        firmName: firmName || null,
        gstNo: gstNo || null,
        mobileNo: mobileNo || null,
        month: monthDate,
        dueDate: new Date(dueDate),
        status: status || 'PENDING',
        filedDate: filedDate ? new Date(filedDate) : null,
        notes: notes || null,
      },
    })

    logGstActivitySafe({
      userId: user.id,
      action: 'CREATE',
      entityType: 'GstFilingEntry',
      entityId: filing.id,
      entityLabel: `${filingType} ${month}`,
      clientName: filing.clientName,
      gstNo: filing.gstNo,
      details: `Created ${filingType} entry for ${filing.clientName}${filing.gstNo ? ` (${filing.gstNo})` : ''}, month ${month}.`,
    })

    return NextResponse.json({ filing }, { status: 201 })
  } catch (err) {
    console.error('POST /api/gst-filings error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
