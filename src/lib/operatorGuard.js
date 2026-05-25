// Phase 11 — single gate for the cross-tenant operator lane. Use at the top
// of every /api/platform/* endpoint. Returns either { ok: true, user } or a
// NextResponse to return directly.
import { NextResponse } from 'next/server'
import { getAuthUser } from '@/lib/auth'
import { userHasPermission } from '@/lib/rbac'

export async function requireOperator(permission = 'platform.view') {
  const user = await getAuthUser()
  if (!user) return { ok: false, res: NextResponse.json({ error: 'Not authenticated' }, { status: 401 }) }
  // A view-as support session must NOT confer operator powers — it's the
  // operator acting AS the target user, not the operator's normal session.
  if (user.supportSession) {
    return { ok: false, res: NextResponse.json({ error: 'Operator actions are disabled during a view-as session' }, { status: 403 }) }
  }
  if (!(await userHasPermission(user, permission))) {
    return { ok: false, res: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) }
  }
  return { ok: true, user }
}
