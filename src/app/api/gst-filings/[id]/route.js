import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
const ALLOWED_STATUSES = ['PENDING', 'FILED', 'OVERDUE', 'SKIPPED']

export async function GET(_req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user) && user.role !== 'bdm') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const { id } = await params
    const filing = await prisma.gstFilingEntry.findUnique({
      where: { id },
      include: { client: { select: { id: true, clientName: true, clientShortCode: true } } },
    })
    if (!filing) return NextResponse.json({ error: 'Filing not found' }, { status: 404 })
    return NextResponse.json({ filing })
  } catch (err) {
    console.error('GET /api/gst-filings/[id] error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

export async function PUT(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const { id } = await params
    const body = await req.json()
    const existing = await prisma.gstFilingEntry.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Filing not found' }, { status: 404 })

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
    if (body.month !== undefined) {
      const [yyyy, mm] = body.month.split('-').map(Number)
      data.month = new Date(yyyy, mm - 1, 1)
    }
    if (body.dueDate !== undefined) data.dueDate = new Date(body.dueDate)
    if (body.status !== undefined) {
      data.status = body.status
      // Auto-set filedDate when transitioning into FILED
      if (body.status === 'FILED' && existing.status !== 'FILED' && body.filedDate === undefined) {
        data.filedDate = new Date()
      }
    }
    if (body.filedDate !== undefined) data.filedDate = body.filedDate ? new Date(body.filedDate) : null
    if (body.notes !== undefined) data.notes = body.notes || null

    const filing = await prisma.gstFilingEntry.update({ where: { id }, data })
    return NextResponse.json({ filing })
  } catch (err) {
    console.error('PUT /api/gst-filings/[id] error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

export async function DELETE(_req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const { id } = await params
    await prisma.gstFilingEntry.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('DELETE /api/gst-filings/[id] error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
