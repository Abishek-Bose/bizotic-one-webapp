import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { getUserPermissions } from '@/lib/rbac'
import { signToken } from '@/lib/jwt'
import { getTrialClaims } from '@/lib/plans'

export async function GET() {
  try {
    const decoded = await getAuthUser()
    if (!decoded) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    const db = forOrg(decoded.organizationId)

    const user = await db.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true, name: true, email: true, phone: true, employeeId: true,
        role: true, designation: true, teamId: true, profilePicture: true, isActive: true, createdAt: true,
        mfaEnabled: true,
        tokenVersion: true,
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
      pendingRequest = await db.profileRequest.findFirst({
        where: { userId: decoded.id, status: 'PENDING' },
        orderBy: { createdAt: 'desc' }
      })
    } catch {
      // ProfileRequest table may not exist yet
    }

    // Surface the active view-as support session (Phase 11) so the UI can
    // render the pinned banner. The claim is on the JWT — pure pass-through.
    const supportSession = decoded.supportSession || null

    // tokenVersion is internal — strip it from the response body before
    // sending. Clients only need mfaEnabled / permissions / display fields.
    const { tokenVersion: _tv, ...userOut } = user
    const response = NextResponse.json({
      user: { ...userOut, permissions, supportSession },
      pendingRequest: pendingRequest || null,
    })

    // Keep the JWT in sync on each load: role/name/email drift (admin changed
    // them without a re-login) and subscription/trial state (so the proxy's
    // edge trial-gate self-heals after the user subscribes). Re-issue the FULL
    // claim set — including organizationId/orgRole — so the refresh never drops
    // tenant context.
    const trialClaims = await getTrialClaims(decoded.organizationId)
    const drifted =
      user.role !== decoded.role ||
      user.name !== decoded.name ||
      user.email !== decoded.email ||
      trialClaims.subStatus !== decoded.subStatus ||
      trialClaims.trialEndsAt !== decoded.trialEndsAt
    if (drifted) {
      const fresh = signToken({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        organizationId: decoded.organizationId,
        orgRole: decoded.orgRole,
        // Carry the tokenVersion through drift refreshes so server-side
        // revocation (Sprint 3 PR 1) keeps working after a name/email change.
        tv: user.tokenVersion,
        ...trialClaims,
        // Preserve an active view-as session across drift-driven refreshes.
        ...(supportSession ? { supportSession } : {}),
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
