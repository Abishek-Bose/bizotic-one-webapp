import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'

const ALLOWED_STATUSES = ['REQUESTED', 'ARN_GENERATED', 'CANCELLED', 'REJECTED', 'REVOKED']
const DATE_FIELDS = new Set(['requestDate', 'effectiveDate', 'revokedDate'])

export async function PUT(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const { id } = await params
    const body = await req.json()
    if (body.status && !ALLOWED_STATUSES.includes(body.status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
    }

    const data = {}
    for (const k of ['clientName', 'firmName', 'gstNo', 'mobileNo', 'arn', 'reason', 'status', 'notes', 'clientId', 'accountingClientId']) {
      if (k in body) data[k] = body[k] || null
    }
    for (const k of DATE_FIELDS) {
      if (k in body) data[k] = body[k] ? new Date(body[k]) : null
    }
    if (data.clientName === null) delete data.clientName

    const entry = await prisma.gstCancelEntry.update({ where: { id }, data })
    return NextResponse.json({ entry })
  } catch (err) {
    console.error('PUT /api/gst-cancels/[id] error:', err)
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 })
  }
}

export async function DELETE(_req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const { id } = await params
    await prisma.gstCancelEntry.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('DELETE /api/gst-cancels/[id] error:', err)
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 })
  }
}
