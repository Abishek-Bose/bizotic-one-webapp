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
    const request = await prisma.leaveRequest.findUnique({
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
    console.error('GET /api/leave-requests/[id] error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// PUT handles two flows:
//  - admin approves/rejects (sets reviewer fields)
//  - employee cancels their own PENDING request
export async function PUT(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

    const { id } = await params
    const existing = await prisma.leaveRequest.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Request not found' }, { status: 404 })

    const body = await req.json()
    const { status, reviewNotes } = body

    // Employee cancelling their own pending request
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
      const request = await prisma.leaveRequest.update({
        where: { id },
        data: { status: 'CANCELLED' },
      })
      return NextResponse.json({ request })
    }

    // Admin path
    if (!ADMIN_STATUSES.includes(status)) {
      return NextResponse.json({ error: 'status must be APPROVED or REJECTED' }, { status: 400 })
    }
    if (existing.status !== 'PENDING') {
      return NextResponse.json({ error: 'This request has already been reviewed' }, { status: 400 })
    }

    const request = await prisma.leaveRequest.update({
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

    // Notify the applicant of the decision. Profile pages aren't role-aware
    // for leave-requests; admin sends them back to their role's leave page.
    const applicantRole = request.user.role
    const applicantLink =
      applicantRole === 'bdm' ? '/bdm/leave-requests' :
      applicantRole === 'team_leader' ? '/leader/leave-requests' :
      applicantRole === 'team_member' ? '/member/leave-requests' :
      '/admin/leave-requests'
    createNotification({
      userId: request.userId,
      type: status === 'APPROVED' ? 'LEAVE_APPROVED' : 'LEAVE_REJECTED',
      title: status === 'APPROVED' ? 'Leave Approved' : 'Leave Rejected',
      message: `Your ${request.leaveType.toLowerCase()} leave request was ${status.toLowerCase()}${reviewNotes?.trim() ? `: ${reviewNotes.trim()}` : ''}`,
      link: applicantLink,
    })

    return NextResponse.json({ request })
  } catch (err) {
    console.error('PUT /api/leave-requests/[id] error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

export async function DELETE(_req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const { id } = await params
    await prisma.leaveRequest.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('DELETE /api/leave-requests/[id] error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
