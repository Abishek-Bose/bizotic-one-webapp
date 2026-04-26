import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'

const ALLOWED_STATUSES = ['PENDING', 'ARN_GENERATED', 'APPROVED', 'REJECTED', 'CLARIFICATION_SOUGHT']

const DATE_FIELDS = new Set(['applicationDate', 'approvalDate', 'rejectionDate'])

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
    for (const k of ['clientName', 'firmName', 'mobileNo', 'email', 'arn', 'gstNo', 'principalPlace', 'businessType', 'state', 'status', 'notes', 'clientId', 'accountingClientId']) {
      if (k in body) data[k] = body[k] || null
    }
    for (const k of DATE_FIELDS) {
      if (k in body) data[k] = body[k] ? new Date(body[k]) : null
    }
    if (data.clientName === null) delete data.clientName  // never null clientName

    const entry = await prisma.gstRegistrationEntry.update({ where: { id }, data })
    return NextResponse.json({ entry })
  } catch (err) {
    console.error('PUT /api/gst-registrations/[id] error:', err)
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 })
  }
}

export async function DELETE(_req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const { id } = await params
    await prisma.gstRegistrationEntry.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('DELETE /api/gst-registrations/[id] error:', err)
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 })
  }
}
