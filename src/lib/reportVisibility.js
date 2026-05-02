// Daily-report audit-trail visibility rules.
//
// Reviewer identity (`reviewedBy.name`) and the full audit history
// (`auditEntries`) are sensitive: who approved / requested-changes on
// whose work. The product spec is "only the full admin and the report's
// submitter can see which sub-admin did the action". A reviewer can also
// see entries they themselves created so their own action history isn't
// hidden from them.
//
// Use these helpers in API routes BEFORE returning a report payload —
// don't push the scope decision to the client, since the data shouldn't
// leave the server in the first place.

export function canSeeReviewer(user, report) {
  if (!user || !report) return false
  if (user.role === 'admin') return true
  if (report.userId === user.id) return true
  if (report.reviewedById && report.reviewedById === user.id) return true
  return false
}

export function canSeeAudit(user, report) {
  if (!user || !report) return false
  if (user.role === 'admin') return true
  if (report.userId === user.id) return true
  return false
}

// Strip reviewer name from a single report based on the caller's role.
// Mutates and returns the report (callers always pass server-fetched
// objects, so mutation is fine and avoids an unnecessary clone).
export function scrubReviewer(user, report) {
  if (!report) return report
  if (!canSeeReviewer(user, report)) report.reviewedBy = null
  return report
}

// Filter audit entries: admins/submitters see all; everyone else sees
// only their own actions.
export function filterAuditEntries(user, report, entries) {
  if (!user || !entries) return []
  if (canSeeAudit(user, report)) return entries
  return entries.filter(e => e.actorId === user.id)
}
