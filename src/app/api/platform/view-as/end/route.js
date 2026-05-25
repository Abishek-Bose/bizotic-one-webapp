// CROSS-TENANT — operator lane; do not use forOrg.
// End an active view-as session: re-issues the operator's own JWT and
// clears the supportSession claim. Idempotent — calling it without an
// active session just returns ok.
import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { signToken } from '@/lib/jwt'
import { getTrialClaims } from '@/lib/plans'
import { getAuthUser } from '@/lib/auth'
import { recordOperatorAction } from '@/lib/operatorAudit'

export async function POST() {
  const current = await getAuthUser()
  if (!current) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  // No support session → nothing to end. Return ok so the UI button is idempotent.
  if (!current.supportSession?.operatorId) {
    return NextResponse.json({ ok: true, redirect: '/platform/customers' })
  }

  const operatorId = current.supportSession.operatorId
  const operator = await prisma.user.findUnique({ where: { id: operatorId } })
  if (!operator || operator.role !== 'platform_owner' || !operator.isActive || operator.isDeleted) {
    // Operator account is gone or no longer eligible — clear cookie and force login.
    const res = NextResponse.json({ ok: true, redirect: '/login' })
    res.cookies.set('token', '', { httpOnly: true, maxAge: 0, path: '/' })
    return res
  }

  const trialClaims = await getTrialClaims(operator.organizationId)
  const token = signToken({
    id: operator.id,
    name: operator.name,
    email: operator.email,
    role: operator.role,
    organizationId: operator.organizationId,
    orgRole: operator.orgRole,
    ...trialClaims,
  })

  await recordOperatorAction({
    operatorId,
    action: 'view_as_end',
    targetOrgId: current.organizationId,
    targetUserId: current.id,
    payload: { durationMs: Date.now() - (current.supportSession.startedAt || Date.now()) },
  })

  const res = NextResponse.json({ ok: true, redirect: '/platform/customers' })
  res.cookies.set('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7,
  })
  return res
}
