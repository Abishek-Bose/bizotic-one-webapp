// Pure, client-safe role helpers. No server-only imports (next/headers, etc.).
// Client components can import from here without pulling server code into
// the browser bundle.

export const ADMIN_ROLES = ['admin', 'sub-admin']

export function isAdmin(user) {
  if (!user) return false
  return ADMIN_ROLES.includes(user.role)
}

// The organization owner — the user who signed the org up. Holds billing and
// org-settings rights. New owners are created with role 'admin' (so all
// admin-gated pages work) plus orgRole 'org-owner' (billing/ownership marker).
export function isOrgOwner(user) {
  return Boolean(user) && user.orgRole === 'org-owner'
}
