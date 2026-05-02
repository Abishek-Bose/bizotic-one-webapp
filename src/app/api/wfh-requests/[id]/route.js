import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
import { createNotification } from '@/lib/notifications'

const ADMIN_STATUSES = ['APPROVED', 'REJECTED']

export async function GET(_req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

    const { id } = await params
    const request = await prisma.wfhRequest.findUnique({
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

    const { id } = await params
    const existing = await prisma.wfhRequest.findUnique({ where: { id } })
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
      const request = await prisma.wfhRequest.update({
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
      const request = await prisma.wfhRequest.update({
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
      const applicantRole = request.user.role
      const applicantLink =
        applicantRole === 'bdm' ? '/bdm/wfh-requests' :
        applicantRole === 'team_leader' ? '/leader/wfh-requests' :
        applicantRole === 'team_member' ? '/member/wfh-requests' :
        '/admin/wfh-requests'
      createNotification({
        userId: request.userId,
        type: 'WFH_CANCELLED',
        title: 'WFH Cancelled',
        message: `Your work-from-home request was cancelled by an admin${reviewNotes?.trim() ? `: ${reviewNotes.trim()}` : ''}`,
        link: applicantLink,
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

    const request = await prisma.wfhRequest.update({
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
    const applicantRole = request.user.role
    const applicantLink =
      applicantRole === 'bdm' ? '/bdm/wfh-requests' :
      applicantRole === 'team_leader' ? '/leader/wfh-requests' :
      applicantRole === 'team_member' ? '/member/wfh-requests' :
      '/admin/wfh-requests'
    createNotification({
      userId: request.userId,
      type: status === 'APPROVED' ? 'WFH_APPROVED' : 'WFH_REJECTED',
      title: status === 'APPROVED' ? 'WFH Approved' : 'WFH Rejected',
      message: `Your work-from-home request was ${status.toLowerCase()}${reviewNotes?.trim() ? `: ${reviewNotes.trim()}` : ''}`,
      link: applicantLink,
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

    const { id } = await params
    await prisma.wfhRequest.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('DELETE /api/wfh-requests/[id] error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
