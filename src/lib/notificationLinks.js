// Build deep-link URLs for in-app notifications. Centralised here so a
// notification dispatched server-side always lands the recipient on a page
// they can actually access — earlier we had hardcoded '/admin/...' /
// '/bdm/...' links that 404'd or 403'd cross-role recipients.
//
// All helpers accept a role string (e.g. 'admin', 'sub-admin', 'bdm',
// 'team_leader', 'team_member') and return a path. Pass the recipient's
// role, not the actor's.

const ADMIN_ROLES = new Set(['admin', 'sub-admin'])
const isAdminRole = (role) => ADMIN_ROLES.has(role)

function rolePrefix(role) {
  if (isAdminRole(role)) return '/admin'
  if (role === 'bdm') return '/bdm'
  if (role === 'team_leader') return '/leader'
  if (role === 'team_member') return '/member'
  return '/admin'
}

export function tasksLink(role) {
  return `${rolePrefix(role)}/tasks`
}

export function billingLink(role) {
  // Member doesn't have a billing sidebar entry today — point at their
  // dashboard instead so the link doesn't drop them onto a 403/empty page.
  if (role === 'team_member') return '/member/dashboard'
  return `${rolePrefix(role)}/billing`
}

export function invoiceDetailLink(role, invoiceId) {
  // Only admin/sub-admin and BDM have a /billing/[id] detail page today.
  // Other roles fall back to the role's billing list (or dashboard for
  // team_member, who has no billing UI yet).
  if (isAdminRole(role) || role === 'bdm') return `${rolePrefix(role)}/billing/${invoiceId}`
  return billingLink(role)
}

export function attendanceLink(role) {
  return `${rolePrefix(role)}/attendance`
}

export function profileRequestsLink(role) {
  // Only admin has a profile-requests management page today.
  return isAdminRole(role) ? '/admin/profile-requests' : `${rolePrefix(role)}/profile`
}

export function reportsLink(role, box = 'inbox', id) {
  // Daily-report pages live under each role group; a top-level /reports
  // doesn't exist and 404s. Pass `id` to deep-link to a specific report —
  // the workspace auto-expands it on load.
  const base = `${rolePrefix(role)}/reports?box=${box}`
  return id ? `${base}&id=${id}` : base
}

export function leadsLink() {
  return '/app/leads'
}

export function dealsLink() {
  return '/app/deals'
}

export function clientsLink() {
  return '/app/clients'
}
