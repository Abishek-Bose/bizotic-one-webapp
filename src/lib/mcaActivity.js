import prisma from '@/lib/prisma'

// Centralised writer for the MCA audit log. Call from POST/PUT/DELETE
// handlers in /api/tasks when the task category is an MCA sub-category
// so admin's MCA Log page picks them up.
//
// The log row is decoupled (no FK back to Task) so DELETEs don't orphan
// the audit trail. Denormalise anything you'll want to display after the
// source row is gone — entityLabel, clientName, companyName, cin, mcaForm.
//
// Failures here MUST NOT break the calling route — use logMcaActivitySafe.
export async function logMcaActivity({
  userId,
  action,        // 'CREATE' | 'UPDATE' | 'DELETE'
  entityType,    // 'CompanyIncorporation' | 'DirectorKyc' | 'AnnualFiling' |
                 // 'ChargeLoan' | 'ShareCapital' | 'LLP' | 'ClosureStrikeOff' | 'EventBased'
  entityId = null,
  entityLabel = null,
  clientName = null,
  companyName = null,
  cin = null,
  mcaForm = null,
  details = null,
}) {
  if (!userId || !action || !entityType) return null
  return prisma.mcaActivity.create({
    data: {
      userId,
      action,
      entityType,
      entityId,
      entityLabel,
      clientName,
      companyName,
      cin,
      mcaForm,
      details,
    },
  })
}

// Fire-and-forget variant — logs the failure to console but never throws.
// Use this from inside route handlers so a logging hiccup doesn't 500 the
// caller's actual operation.
export function logMcaActivitySafe(input) {
  return logMcaActivity(input).catch(err => {
    console.error('[mcaActivity] failed to log:', err?.message || err)
    return null
  })
}

// Maps a Task category string to the entityType stored in McaActivity rows.
// Returns null for non-MCA categories so callers can early-return.
export function mcaEntityTypeFor(category) {
  switch (category) {
    case 'Company Incorporation Forms': return 'CompanyIncorporation'
    case 'Director & KYC Forms':        return 'DirectorKyc'
    case 'Annual Filing Forms':         return 'AnnualFiling'
    case 'Charge & Loan Related':       return 'ChargeLoan'
    case 'Share & Capital Related':     return 'ShareCapital'
    case 'LLP Forms':                   return 'LLP'
    case 'Closure / Strike Off':        return 'ClosureStrikeOff'
    case 'Event Based Forms':           return 'EventBased'
    default:                            return null
  }
}
