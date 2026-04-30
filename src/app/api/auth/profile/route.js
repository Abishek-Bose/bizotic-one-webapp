import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
import bcrypt from 'bcryptjs'
import { sendProfileRequestEmail } from '@/lib/email'
import { createNotification } from '@/lib/notifications'

// PUT /api/auth/profile — Update own profile (admin: direct, others: request)
export async function PUT(req) {
  try {
    const decoded = await getAuthUser()
    if (!decoded) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    const { name, email: rawEmail, phone, currentPassword, newPassword } = await req.json()

    if (!name || !rawEmail) {
      return NextResponse.json({ error: 'Name and email are required' }, { status: 400 })
    }

    const email = String(rawEmail).trim().toLowerCase()

    const user = await prisma.user.findUnique({ where: { id: decoded.id } })
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Password change — always direct for all roles
    if (newPassword) {
      if (!currentPassword) {
        return NextResponse.json({ error: 'Current password is required to set a new password' }, { status: 400 })
      }
      const valid = await bcrypt.compare(currentPassword, user.password)
      if (!valid) {
        return NextResponse.json({ error: 'Current password is incorrect' }, { status: 403 })
      }
      if (newPassword.length < 6) {
        return NextResponse.json({ error: 'New password must be at least 6 characters' }, { status: 400 })
      }
      await prisma.user.update({
        where: { id: decoded.id },
        data: { password: await bcrypt.hash(newPassword, 10) }
      })

      // If only changing password (no profile field changes), return early
      if (name === user.name && email === user.email && (phone || '') === (user.phone || '')) {
        return NextResponse.json({ message: 'Password updated successfully' })
      }
    }

    // Admin: direct update
    if (isAdmin(decoded)) {
      if (email !== user.email) {
        const existing = await prisma.user.findFirst({
          where: { email: { equals: email, mode: 'insensitive' }, id: { not: decoded.id } },
        })
        if (existing) {
          return NextResponse.json({ error: 'Email already in use' }, { status: 409 })
        }
      }

      const updated = await prisma.user.update({
        where: { id: decoded.id },
        data: { name, email, phone: phone || null },
        select: { id: true, name: true, email: true, phone: true, employeeId: true, role: true, profilePicture: true, isActive: true, createdAt: true }
      })

      return NextResponse.json({ user: updated })
    }

    // Non-admin: submit a profile change request
    // Check for existing pending request
    const existingRequest = await prisma.profileRequest.findFirst({
      where: { userId: decoded.id, status: 'PENDING' }
    })
    if (existingRequest) {
      return NextResponse.json({ error: 'You already have a pending profile change request' }, { status: 409 })
    }

    // Only create request if something actually changed
    const requestedName = name !== user.name ? name : null
    const requestedEmail = email !== user.email ? email : null
    const requestedPhone = (phone || '') !== (user.phone || '') ? (phone || null) : null

    if (!requestedName && !requestedEmail && requestedPhone === null && !newPassword) {
      return NextResponse.json({ error: 'No changes detected' }, { status: 400 })
    }

    // Check if there are actual profile field changes to request
    if (!requestedName && !requestedEmail && requestedPhone === null) {
      // Only password was changed (already handled above)
      return NextResponse.json({ message: 'Password updated successfully' })
    }

    // Validate email uniqueness if requesting email change
    if (requestedEmail) {
      const existing = await prisma.user.findFirst({
        where: { email: { equals: requestedEmail, mode: 'insensitive' }, id: { not: decoded.id } },
      })
      if (existing) {
        return NextResponse.json({ error: 'Email already in use' }, { status: 409 })
      }
    }

    const request = await prisma.profileRequest.create({
      data: {
        userId: decoded.id,
        requestedName,
        requestedEmail,
        requestedPhone,
      }
    })

    // Notify all admins (non-blocking)
    const admins = await prisma.user.findMany({
      where: { role: { in: ['admin', 'sub-admin'] }, isActive: true, isDeleted: false },
      select: { id: true, email: true, name: true }
    })
    const changes = []
    if (requestedName) changes.push(`Name → ${requestedName}`)
    if (requestedEmail) changes.push(`Email → ${requestedEmail}`)
    if (requestedPhone !== null) changes.push(`Phone → ${requestedPhone || '(remove)'}`)

    for (const admin of admins) {
      createNotification({
        userId: admin.id || '',
        type: 'PROFILE_REQUEST',
        title: 'New Profile Change Request',
        message: `${user.name} requested profile changes: ${changes.join(', ')}`,
        link: '/admin/profile-requests',
      })
      sendProfileRequestEmail({
        adminEmail: admin.email,
        adminName: admin.name,
        requesterName: user.name,
        changes,
      }).catch(() => {})
    }

    return NextResponse.json({
      message: 'Profile change request submitted for admin approval',
      request
    })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
