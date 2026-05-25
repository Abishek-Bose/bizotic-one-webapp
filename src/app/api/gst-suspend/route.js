import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { logGstActivitySafe } from '@/lib/gstActivity'
const ALLOWED_STATUSES = ['SUSPEND', 'BY_DEPARTMENT']

// GET /api/gst-suspend?status=&search=&page=&limit=
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    // Read access for any authenticated user; mutations remain admin-only.
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status')
    const search = searchParams.get('search')
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '50', 10)

    const where = {}
    if (status) where.status = status
    if (search) {
      where.OR = [
        { clientName: { contains: search, mode: 'insensitive' } },
        { firmName: { contains: search, mode: 'insensitive' } },
        { gstNo: { contains: search, mode: 'insensitive' } },
        { mobileNo: { contains: search } },
      ]
    }

    const [entries, total] = await Promise.all([
      db.gstSuspendEntry.findMany({
        where,
        include: { client: { select: { id: true, clientName: true, clientShortCode: true } } },
        orderBy: [{ date: 'desc' }, { clientName: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.gstSuspendEntry.count({ where }),
    ])

    return NextResponse.json({ entries, total, page, limit, totalPages: Math.ceil(total / limit) })
  } catch (err) {
    console.error('GET /api/gst-suspend error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// POST /api/gst-suspend
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

    const body = await req.json()
    const { clientId, accountingClientId, clientName, firmName, gstNo, mobileNo, date, suspendedDate, status, notes } = body

    if (!clientName || !date) {
      return NextResponse.json({ error: 'clientName and date are required' }, { status: 400 })
    }
    if (status && !ALLOWED_STATUSES.includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
    }

    const entry = await db.gstSuspendEntry.create({
      data: {
        clientId: clientId || null,
        accountingClientId: accountingClientId || null,
        clientName,
        firmName: firmName || null,
        gstNo: gstNo || null,
        mobileNo: mobileNo || null,
        date: new Date(date),
        suspendedDate: suspendedDate ? new Date(suspendedDate) : null,
        status: status || 'SUSPEND',
        notes: notes || null,
      },
    })

    logGstActivitySafe({
      userId: user.id,
      action: 'CREATE',
      entityType: 'GstSuspendEntry',
      entityId: entry.id,
      entityLabel: `GST Suspend (${entry.status}) for ${entry.clientName}`,
      clientName: entry.clientName,
      gstNo: entry.gstNo,
      details: `Created GST suspend entry for ${entry.clientName}${entry.gstNo ? ` (${entry.gstNo})` : ''}, status ${entry.status}.`,
    })

    return NextResponse.json({ entry }, { status: 201 })
  } catch (err) {
    console.error('POST /api/gst-suspend error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
