// Subscription plan catalog + limit enforcement helpers.
//
// Plan shape mirrors WebLedger (Basic / Standard / Business / Enterprise) but
// offers BOTH monthly and annual cycles (their annual-only model is our edge).
// Amounts are in paise (INR) — Razorpay's smallest unit. -1 means unlimited.
import prisma from '@/lib/prisma'

export const PLAN_CODES = ['BASIC', 'STANDARD', 'BUSINESS', 'ENTERPRISE']

// Limits per plan code (cycle-independent).
// aiEnabled gates the advisory AI features (GST notice summary, anomaly flags,
// CMA drafts) — a priceable add-on, available from STANDARD up.
export const PLAN_LIMITS = {
  BASIC:      { userLimit: 1,  workboardLimit: 3,  gstCredits: 100,  aiEnabled: false },
  STANDARD:   { userLimit: 5,  workboardLimit: 15, gstCredits: 1000, aiEnabled: true },
  BUSINESS:   { userLimit: 15, workboardLimit: 30, gstCredits: 5000, aiEnabled: true },
  ENTERPRISE: { userLimit: -1, workboardLimit: -1, gstCredits: -1,   aiEnabled: true },
}

// Pricing in paise. Annual ≈ 10× monthly (2 months free). Enterprise = contact.
export const PLAN_PRICING = {
  BASIC:      { MONTHLY: 29900,  ANNUAL: 299900,  label: 'Basic' },
  STANDARD:   { MONTHLY: 59900,  ANNUAL: 599900,  label: 'Standard' },
  BUSINESS:   { MONTHLY: 119900, ANNUAL: 1199900, label: 'Business', recommended: true },
  ENTERPRISE: { MONTHLY: 0,      ANNUAL: 0,       label: 'Enterprise', custom: true },
}

const UNLIMITED = -1

export class PlanLimitError extends Error {
  constructor(code, message) {
    super(message)
    this.name = 'PlanLimitError'
    this.code = code // e.g. 'PLAN_LIMIT_USERS'
  }
}

// Resolve the org's effective limits from its live subscription/plan, falling
// back to the static catalog by plan code.
export async function getOrgPlan(organizationId) {
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    include: { subscription: { include: { plan: true } } },
  })
  if (!org) return null
  const plan = org.subscription?.plan
  const code = plan?.code || 'BASIC'
  // aiEnabled isn't a DB column on Plan; derive it from the static catalog by
  // code so it works for both DB-backed and fallback plans.
  const aiEnabled = (PLAN_LIMITS[code] || PLAN_LIMITS.BASIC).aiEnabled
  const limits = plan
    ? { userLimit: plan.userLimit, workboardLimit: plan.workboardLimit, gstCredits: plan.gstCredits, aiEnabled }
    : PLAN_LIMITS[code] || PLAN_LIMITS.BASIC
  return { org, code, limits, status: org.subscription?.status || 'TRIALING' }
}

// Compact subscription state for the JWT, so the edge proxy can gate expired
// trials without a DB read. trialEndsAt is an epoch-ms number (JWT-friendly).
export async function getTrialClaims(organizationId) {
  if (!organizationId) return {}
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { isInternal: true, subscription: { select: { status: true, trialEndsAt: true } } },
  })
  if (!org) return {}
  return {
    isInternal: org.isInternal || false,
    subStatus: org.subscription?.status || null,
    trialEndsAt: org.subscription?.trialEndsAt ? org.subscription.trialEndsAt.getTime() : null,
  }
}

export async function assertCanAddUser(organizationId) {
  const info = await getOrgPlan(organizationId)
  if (!info) throw new PlanLimitError('ORG_NOT_FOUND', 'Organization not found')
  const { userLimit } = info.limits
  if (userLimit === UNLIMITED) return
  const count = await prisma.user.count({ where: { organizationId, isDeleted: false } })
  if (count >= userLimit) {
    throw new PlanLimitError(
      'PLAN_LIMIT_USERS',
      `Your ${info.code} plan allows ${userLimit} user${userLimit === 1 ? '' : 's'}. Upgrade to add more.`
    )
  }
}

export async function assertCanCreateWorkboard(organizationId) {
  const info = await getOrgPlan(organizationId)
  if (!info) throw new PlanLimitError('ORG_NOT_FOUND', 'Organization not found')
  const { workboardLimit } = info.limits
  if (workboardLimit === UNLIMITED) return
  // Teams are the workboard analog in this schema.
  const count = await prisma.team.count({ where: { organizationId } })
  if (count >= workboardLimit) {
    throw new PlanLimitError(
      'PLAN_LIMIT_WORKBOARDS',
      `Your ${info.code} plan allows ${workboardLimit} workboards. Upgrade to add more.`
    )
  }
}

export async function getUsage(organizationId) {
  const info = await getOrgPlan(organizationId)
  if (!info) return null
  const [users, teams] = await Promise.all([
    prisma.user.count({ where: { organizationId, isDeleted: false } }),
    prisma.team.count({ where: { organizationId } }),
  ])
  return {
    plan: info.code,
    status: info.status,
    aiEnabled: info.limits.aiEnabled,
    users: { used: users, limit: info.limits.userLimit },
    workboards: { used: teams, limit: info.limits.workboardLimit },
    gstCredits: { remaining: info.org.gstCreditBalance, overage: info.org.gstOverageCount, limit: info.limits.gstCredits },
  }
}

// Meter one GST notice-fetch call. Decrements the credit balance; if exhausted,
// the call still proceeds (allow + bill overage later) and overage accrues.
// Returns { billed: boolean }.
export async function consumeGstCredit(organizationId, { userId, endpoint, gstin } = {}) {
  if (!organizationId) return { billed: false }
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { gstCreditBalance: true },
  })
  const billed = (org?.gstCreditBalance ?? 0) > 0
  await prisma.$transaction([
    prisma.organization.update({
      where: { id: organizationId },
      data: billed
        ? { gstCreditBalance: { decrement: 1 } }
        : { gstOverageCount: { increment: 1 } },
    }),
    prisma.gstApiCall.create({
      data: { organizationId, userId: userId || null, endpoint: endpoint || 'unknown', gstin: gstin || null, billedCredit: billed },
    }),
  ])
  return { billed }
}

// Guard AI routes by plan. Throws PlanLimitError('PLAN_LIMIT_AI') when the
// org's plan does not include the advisory AI add-on.
export async function assertAiEnabled(organizationId) {
  const info = await getOrgPlan(organizationId)
  if (!info) throw new PlanLimitError('ORG_NOT_FOUND', 'Organization not found')
  if (!info.limits.aiEnabled) {
    throw new PlanLimitError(
      'PLAN_LIMIT_AI',
      `AI assist isn't included in your ${info.code} plan. Upgrade to Standard or higher to use it.`
    )
  }
}

// Replenish credits to the plan allotment at the start of a billing period.
export async function resetGstCredits(organizationId) {
  const info = await getOrgPlan(organizationId)
  if (!info) return
  const allot = info.limits.gstCredits
  await prisma.organization.update({
    where: { id: organizationId },
    data: { gstCreditBalance: allot === UNLIMITED ? 1000000 : allot, gstOverageCount: 0 },
  })
}
