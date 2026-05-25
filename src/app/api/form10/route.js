import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { logGstActivitySafe } from '@/lib/gstActivity'

const ALLOWED_STATUSES = ['PENDING', 'FILED', 'APPROVED', 'REJECTED']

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
      db.form10Entry.findMany({
        where,
        orderBy: [{ dueDate: 'asc' }, { clientName: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.form10Entry.count({ where }),
    ])

    return NextResponse.json({ entries, total, page, limit, totalPages: Math.ceil(total / limit) })
  } catch (err) {
    console.error('GET /api/form10 error:', err)
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 })
  }
}

export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

    const body = await req.json()
    const { clientName, cancelledOn, dueDate, status } = body
    if (!clientName || !cancelledOn || !dueDate) {
      return NextResponse.json({ error: 'clientName, cancelledOn and dueDate are required' }, { status: 400 })
    }
    if (status && !ALLOWED_STATUSES.includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
    }
    const entry = await db.form10Entry.create({
      data: {
        clientName: String(clientName).trim(),
        firmName: body.firmName || null,
        gstNo: body.gstNo || null,
        mobileNo: body.mobileNo || null,
        cancelledOn: new Date(cancelledOn),
        dueDate: new Date(dueDate),
        filedDate: body.filedDate ? new Date(body.filedDate) : null,
        arn: body.arn || null,
        status: status || 'PENDING',
        notes: body.notes || null,
        clientId: body.clientId || null,
        accountingClientId: body.accountingClientId || null,
      },
    })

    logGstActivitySafe({
      userId: user.id,
      action: 'CREATE',
      entityType: 'Form10',
      entityId: entry.id,
      entityLabel: `Form 10 ${entry.arn || entry.gstNo || entry.clientName}`,
      clientName: entry.clientName,
      gstNo: entry.gstNo,
      details: `Created Form 10 entry for ${entry.clientName}${entry.gstNo ? ` (${entry.gstNo})` : ''}, status ${entry.status}.`,
    })

    return NextResponse.json({ entry }, { status: 201 })
  } catch (err) {
    console.error('POST /api/form10 error:', err)
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 })
  }
}
