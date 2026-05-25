import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
import { notify } from '@/lib/notify'

const ADMIN_STATUSES = ['APPROVED', 'REJECTED']

export async function GET(_req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

    const { id } = await params
    const request = await db.wfhRequest.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true, role: true, employeeId: true } },
        reviewedBy: { select: { id: true, name: true } },
      },
    })
    if (!request) return NextResponse.json({ error: 'Request not found' }, { status: 404 })
    if (!isAdmin(user) && request.userId !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    return NextResponse.json({ request })
  } catch (err) {
    console.error('GET /api/wfh-requests/[id] error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

export async function PUT(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

    const { id } = await params
    const existing = await db.wfhRequest.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Request not found' }, { status: 404 })

    const body = await req.json()
    const { status, reviewNotes } = body

    // Employee can only cancel their own pending request.
    if (!isAdmin(user)) {
      if (existing.userId !== user.id) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
      }
      if (status !== 'CANCELLED') {
        return NextResponse.json({ error: 'Only admins can approve or reject' }, { status: 403 })
      }
      if (existing.status !== 'PENDING') {
        return NextResponse.json({ error: 'Only pending requests can be cancelled' }, { status: 400 })
      }
      const request = await db.wfhRequest.update({
        where: { id },
        data: { status: 'CANCELLED' },
      })
      return NextResponse.json({ request })
    }

    // Admin can also cancel an APPROVED entry (e.g. revoking an
    // accidental office-wide grant). Pending → CANCELLED is the
    // employee path above; this branch handles APPROVED → CANCELLED.
    if (status === 'CANCELLED') {
      if (existing.status !== 'APPROVED' && existing.status !== 'PENDING') {
        return NextResponse.json({ error: `Cannot cancel a ${existing.status.toLowerCase()} request` }, { status: 400 })
      }
      const request = await db.wfhRequest.update({
        where: { id },
        data: {
          status: 'CANCELLED',
          reviewedById: user.id,
          reviewedAt: new Date(),
          reviewNotes: reviewNotes?.trim() || 'Cancelled by admin',
        },
        include: {
          user: { select: { id: true, name: true, email: true, role: true, employeeId: true } },
          reviewedBy: { select: { id: true, name: true } },
        },
      })
      notify({
        scope: 'user',
        recipientId: request.userId,
        organizationId: user.organizationId,
        event: 'WFH_DECISION',
        context: { decision: 'CANCELLED', reviewNotes },
      })
      return NextResponse.json({ request })
    }

    // Admin approve / reject.
    if (!ADMIN_STATUSES.includes(status)) {
      return NextResponse.json({ error: 'status must be APPROVED, REJECTED, or CANCELLED' }, { status: 400 })
    }
    if (existing.status !== 'PENDING') {
      return NextResponse.json({ error: 'This request has already been reviewed' }, { status: 400 })
    }

    const request = await db.wfhRequest.update({
      where: { id },
      data: {
        status,
        reviewedById: user.id,
        reviewedAt: new Date(),
        reviewNotes: reviewNotes?.trim() || null,
      },
      include: {
        user: { select: { id: true, name: true, email: true, role: true, employeeId: true } },
        reviewedBy: { select: { id: true, name: true } },
      },
    })

    // Notify the applicant of the decision
    notify({
      scope: 'user',
      recipientId: request.userId,
      organizationId: user.organizationId,
      event: 'WFH_DECISION',
      context: { decision: status, reviewNotes },
    })

    return NextResponse.json({ request })
  } catch (err) {
    console.error('PUT /api/wfh-requests/[id] error:', err)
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
    await db.wfhRequest.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('DELETE /api/wfh-requests/[id] error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
