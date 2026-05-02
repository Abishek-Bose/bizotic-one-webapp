import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { getUserPermissions } from '@/lib/rbac'
import { signToken } from '@/lib/jwt'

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

    const response = NextResponse.json({ user: { ...user, permissions }, pendingRequest: pendingRequest || null })

    // If the DB role has drifted from the JWT role (admin promoted/demoted
    // the user without forcing a re-login), refresh the cookie so the proxy
    // and other JWT-only checks pick up the new role on the next request.
    // Same goes for the cached name/email — keeps the JWT in sync with
    // whatever the user just sees in the dropdown.
    if (
      user.role !== decoded.role ||
      user.name !== decoded.name ||
      user.email !== decoded.email
    ) {
      const fresh = signToken({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      })
      response.cookies.set('token', fresh, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 7,
      })
    }

    return response
  } catch (err) {
    console.error('[/api/auth/me] Error:', err?.message || err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
