// Single source of truth for which Prisma models are tenant-scoped.
//
// GLOBAL models have NO `organizationId` column and must never be scoped:
//   - Organization      : the tenant root itself (queried by id)
//   - Permission        : shared master permission catalog
//   - Plan              : shared subscription plan catalog
//   - WebhookEvent      : provider-level idempotency ledger
//   - EmailVerificationToken : looked up during signup/verify, before an org
//                              context exists
//
// Every other model carries `organizationId` and IS scoped. New tenant models
// are scoped by default — only add a model here if it is genuinely global.
export const GLOBAL_MODELS = new Set([
  'Organization',
  'Permission',
  'Plan',
  'WebhookEvent',
  'EmailVerificationToken',
  // Phase 2: inbound demo leads exist before any organization.
  'DemoRequest',
  // Phase 11: operator audit log is cross-tenant by design (written from the
  // /api/platform/* lane that acts across all organizations).
  'OperatorAuditLog',
])

export function isTenantModel(model) {
  return Boolean(model) && !GLOBAL_MODELS.has(model)
}
