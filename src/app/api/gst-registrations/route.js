import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { logGstActivitySafe } from '@/lib/gstActivity'

const ALLOWED_STATUSES = ['PENDING', 'ARN_GENERATED', 'APPROVED', 'REJECTED', 'CLARIFICATION_SOUGHT']

// GET /api/gst-registrations?status=&search=&page=&limit=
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
        { arn: { contains: search, mode: 'insensitive' } },
        { mobileNo: { contains: search } },
      ]
    }

    const [entries, total] = await Promise.all([
      db.gstRegistrationEntry.findMany({
        where,
        orderBy: [{ applicationDate: 'desc' }, { clientName: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.gstRegistrationEntry.count({ where }),
    ])

    return NextResponse.json({ entries, total, page, limit, totalPages: Math.ceil(total / limit) })
  } catch (err) {
    console.error('GET /api/gst-registrations error:', err)
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 })
  }
}

// POST /api/gst-registrations
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

    const body = await req.json()
    const { clientName, applicationDate, status } = body
    if (!clientName || !applicationDate) {
      return NextResponse.json({ error: 'clientName and applicationDate are required' }, { status: 400 })
    }
    if (status && !ALLOWED_STATUSES.includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
    }
    const entry = await db.gstRegistrationEntry.create({
      data: {
        clientName: String(clientName).trim(),
        firmName: body.firmName || null,
        mobileNo: body.mobileNo || null,
        email: body.email || null,
        arn: body.arn || null,
        gstNo: body.gstNo || null,
        applicationDate: new Date(applicationDate),
        approvalDate: body.approvalDate ? new Date(body.approvalDate) : null,
        rejectionDate: body.rejectionDate ? new Date(body.rejectionDate) : null,
        principalPlace: body.principalPlace || null,
        businessType: body.businessType || null,
        state: body.state || null,
        status: status || 'PENDING',
        notes: body.notes || null,
        clientId: body.clientId || null,
        accountingClientId: body.accountingClientId || null,
      },
    })

    logGstActivitySafe({
      userId: user.id,
      action: 'CREATE',
      entityType: 'GstRegistration',
      entityId: entry.id,
      entityLabel: `GST Registration ${entry.arn || entry.gstNo || entry.clientName}`,
      clientName: entry.clientName,
      gstNo: entry.gstNo,
      details: `Created GST registration entry for ${entry.clientName}${entry.arn ? `, ARN ${entry.arn}` : ''}${entry.gstNo ? `, GSTIN ${entry.gstNo}` : ''}, status ${entry.status}.`,
    })

    return NextResponse.json({ entry }, { status: 201 })
  } catch (err) {
    console.error('POST /api/gst-registrations error:', err)
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 })
  }
}
