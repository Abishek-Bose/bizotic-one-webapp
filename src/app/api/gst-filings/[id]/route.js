import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { logGstActivitySafe } from '@/lib/gstActivity'

const ALLOWED_STATUSES = ['PENDING', 'FILED', 'OVERDUE', 'SKIPPED']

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

    const summary = diffSummary(existing, filing, ['status', 'filedDate', 'dueDate', 'clientName', 'firmName', 'gstNo', 'mobileNo', 'notes'])
    logGstActivitySafe({
      userId: user.id,
      action: 'UPDATE',
      entityType: 'GstFilingEntry',
      entityId: filing.id,
      entityLabel: `${filing.filingType} ${filing.month?.toISOString().slice(0, 7)}`,
      clientName: filing.clientName,
      gstNo: filing.gstNo,
      details: summary || 'No-op update',
    })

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

    const { id } = await params
    const existing = await prisma.gstFilingEntry.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Filing not found' }, { status: 404 })
    await prisma.gstFilingEntry.delete({ where: { id } })

    logGstActivitySafe({
      userId: user.id,
      action: 'DELETE',
      entityType: 'GstFilingEntry',
      entityId: existing.id,
      entityLabel: `${existing.filingType} ${existing.month?.toISOString().slice(0, 7)}`,
      clientName: existing.clientName,
      gstNo: existing.gstNo,
      details: `Deleted ${existing.filingType} for ${existing.clientName}${existing.gstNo ? ` (${existing.gstNo})` : ''}`,
    })

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('DELETE /api/gst-filings/[id] error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
