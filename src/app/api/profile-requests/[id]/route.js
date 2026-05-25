import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
import { createNotification } from '@/lib/notifications'

// PUT /api/profile-requests/[id] — Approve or reject (admin only)
export async function PUT(req, { params }) {
  try {
    const decoded = await getAuthUser()
    if (!decoded || !isAdmin(decoded)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }
    const db = forOrg(decoded.organizationId)

    const { id } = await params
    const { action, rejectionNote } = await req.json()

    if (!['approve', 'reject'].includes(action)) {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }

    const request = await db.profileRequest.findUnique({
      where: { id },
      include: { user: true }
    })

    if (!request) {
      return NextResponse.json({ error: 'Request not found' }, { status: 404 })
    }

    if (request.status !== 'PENDING') {
      return NextResponse.json({ error: 'Request already processed' }, { status: 400 })
    }

    if (action === 'approve') {
      const updateData = {}
      if (request.requestedName) updateData.name = request.requestedName
      if (request.requestedEmail) {
        // Re-validate email uniqueness at approval time
        const existing = await db.user.findUnique({ where: { email: request.requestedEmail } })
        if (existing && existing.id !== request.userId) {
          return NextResponse.json({ error: 'Requested email is already taken' }, { status: 409 })
        }
        updateData.email = request.requestedEmail
      }
      if (request.requestedPhone !== null) updateData.phone = request.requestedPhone || null
      if (request.requestedProfilePicture) updateData.profilePicture = request.requestedProfilePicture

      // Transaction: update user + mark request approved
      const [updatedRequest] = await db.$transaction([
        db.profileRequest.update({
          where: { id },
          data: { status: 'APPROVED' }
        }),
        db.user.update({
          where: { id: request.userId },
          data: updateData
        })
      ])

      // Notify user about approval
      createNotification({
        userId: request.userId,
        type: 'PROFILE_APPROVED',
        title: 'Profile Change Approved',
        message: 'Your profile change request has been approved',
      })

      return NextResponse.json({ request: updatedRequest })
    }

    // Reject
    const updated = await db.profileRequest.update({
      where: { id },
      data: { status: 'REJECTED', rejectionNote: rejectionNote || null }
    })

    // Notify user about rejection
    createNotification({
      userId: request.userId,
      type: 'PROFILE_REJECTED',
      title: 'Profile Change Rejected',
      message: rejectionNote
        ? `Your profile change request was rejected: ${rejectionNote}`
        : 'Your profile change request was rejected',
    })

    return NextResponse.json({ request: updated })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
