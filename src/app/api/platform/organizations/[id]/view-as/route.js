// CROSS-TENANT — operator lane; do not use forOrg.
//
// View-as impersonation: mints a REAL per-user JWT for a customer-org user,
// stamped with a `supportSession` claim. The operator sees the customer's UI
// exactly as that user would — existing forOrg tenant scoping still applies,
// so we never need a god-mode toggle. The session expires in 30 minutes and
// is bannered + audited on every mutating action.
import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { signToken } from '@/lib/jwt'
import { getTrialClaims } from '@/lib/plans'
import { requireOperator } from '@/lib/operatorGuard'
import { recordOperatorAction } from '@/lib/operatorAudit'

const SESSION_TTL_MIN = 30

function dashboardForRole(role) {
  const map = {
    admin: '/admin/dashboard',
    'sub-admin': '/admin/dashboard',
    bdm: '/bdm/dashboard',
    team_leader: '/leader/dashboard',
    team_member: '/member/dashboard',
  }
  return map[role] || '/app'
}

export async function POST(req, { params }) {
  const g = await requireOperator('platform.view_as')
  if (!g.ok) return g.res

  const { id: orgId } = await params
  const body = await req.json().catch(() => ({}))
  const userId = (body?.userId || '').trim()
  const reason = (body?.reason || '').trim() || null
  if (!userId) return NextResponse.json({ error: 'userId is required' }, { status: 400 })

  const targetUser = await prisma.user.findUnique({ where: { id: userId } })
  if (!targetUser) return NextResponse.json({ error: 'Target user not found' }, { status: 404 })
  if (targetUser.organizationId !== orgId) {
    return NextResponse.json({ error: 'Target user does not belong to this organization' }, { status: 400 })
  }
  if (targetUser.isDeleted || !targetUser.isActive) {
    return NextResponse.json({ error: 'Target user is inactive' }, { status: 400 })
  }
  if (targetUser.role === 'platform_owner') {
    return NextResponse.json({ error: 'Cannot impersonate another platform operator' }, { status: 400 })
  }

  const startedAt = Date.now()
  const expiresAt = startedAt + SESSION_TTL_MIN * 60 * 1000
  const trialClaims = await getTrialClaims(targetUser.organizationId)

  const token = signToken({
    id: targetUser.id,
    name: targetUser.name,
    email: targetUser.email,
    role: targetUser.role,
    organizationId: targetUser.organizationId,
    orgRole: targetUser.orgRole,
    ...trialClaims,
    supportSession: {
      operatorId: g.user.id,
      operatorEmail: g.user.email,
      originalUserId: g.user.id,
      startedAt,
      expiresAt,
    },
  })

  await recordOperatorAction({
    operatorId: g.user.id,
    action: 'view_as_start',
    targetOrgId: orgId,
    targetUserId: targetUser.id,
    payload: { reason, expiresAt, targetEmail: targetUser.email, targetRole: targetUser.role },
  })

  const res = NextResponse.json({
    ok: true,
    redirect: dashboardForRole(targetUser.role),
    expiresAt,
  })
  res.cookies.set('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    // Cookie outlives the supportSession (which expires in 30m) so the operator
    // still has a token to call /api/platform/view-as/end with after expiry.
    maxAge: 60 * 60,
  })
  return res
}
