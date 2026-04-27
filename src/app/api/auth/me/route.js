import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { getUserPermissions } from '@/lib/rbac'

export async function GET() {
  try {
    const decoded = await getAuthUser()
    if (!decoded) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true, name: true, email: true, phone: true, employeeId: true,
        role: true, designation: true, teamId: true, profilePicture: true, isActive: true, createdAt: true,
      }
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Inject the user's resolved permission set so client components can hide
    // links/buttons without per-permission round trips. Server-side route
    // handlers still call userHasPermission() — this is for UX only.
    const permissions = await getUserPermissions(user)

    let pendingRequest = null
    try {
      pendingRequest = await prisma.profileRequest.findFirst({
        where: { userId: decoded.id, status: 'PENDING' },
        orderBy: { createdAt: 'desc' }
      })
    } catch {
      // ProfileRequest table may not exist yet
    }

    return NextResponse.json({ user: { ...user, permissions }, pendingRequest: pendingRequest || null })
  } catch (err) {
    console.error('[/api/auth/me] Error:', err?.message || err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
