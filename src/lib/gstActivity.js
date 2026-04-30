import prisma from '@/lib/prisma'

// Centralised writer for the GST audit log. Call from POST/PUT/DELETE
// handlers in the GST module so admin's GST Log page picks them up.
//
// The log row is decoupled (no FK back to the entity) so DELETEs don't
// orphan the audit trail. Denormalize anything you'll want to display
// after the source row is gone — `entityLabel`, `clientName`, `gstNo`.
//
// Failures here MUST NOT break the calling route — wrap the call in try/catch
// at the call site OR use the safe wrapper below.
export async function logGstActivity({
  userId,
  action,        // 'CREATE' | 'UPDATE' | 'DELETE' | 'SYNC' | 'IMPORT' | 'REFRESH_NAMES' | 'DEDUPE'
  entityType,    // 'GstFilingEntry' | 'GstSuspendEntry' | 'GstNoticeEntry' | 'GstRegistration' | 'GstCancel' | 'Form10'
  entityId = null,
  entityLabel = null,
  clientName = null,
  gstNo = null,
  details = null,
}) {
  if (!userId || !action || !entityType) return null
  return prisma.gstActivity.create({
    data: {
      userId,
      action,
      entityType,
      entityId,
      entityLabel,
      clientName,
      gstNo,
      details,
    },
  })
}

// Fire-and-forget variant — logs the failure to console but never throws.
// Use this from inside route handlers so a logging hiccup doesn't 500 the
// caller's actual operation.
export function logGstActivitySafe(input) {
  return logGstActivity(input).catch(err => {
    console.error('[gstActivity] failed to log:', err?.message || err)
    return null
  })
}
