// Phase 11 — operator audit log helpers. Never throws — a logging failure
// must not block the underlying action.
import prisma from '@/lib/prisma'

// Record a cross-tenant operator action.
//   action: 'suspend' | 'resume' | 'change_plan' | 'extend_trial'
//         | 'view_as_start' | 'view_as_end' | 'write_during_support'
export async function recordOperatorAction({ operatorId, action, targetOrgId, targetUserId, payload } = {}) {
  if (!operatorId || !action) return
  try {
    await prisma.operatorAuditLog.create({
      data: {
        operatorId,
        action,
        targetOrgId: targetOrgId || null,
        targetUserId: targetUserId || null,
        payload: payload ?? null,
      },
    })
  } catch (err) {
    console.error('[operatorAudit] write failed (non-fatal):', err?.message || err)
  }
}

// Best-effort attribution of writes made during a view-as support session.
// Called from any mutating per-org endpoint that's worth attributing.
//   user is the auth user resolved by getAuthUser() — may carry .supportSession
export async function recordSupportWrite(user, { action, target } = {}) {
  if (!user?.supportSession) return
  await recordOperatorAction({
    operatorId: user.supportSession.operatorId,
    action: 'write_during_support',
    targetOrgId: user.organizationId,
    targetUserId: user.id,
    payload: { underlyingAction: action, target: target || null, originalUserId: user.supportSession.originalUserId },
  })
}
