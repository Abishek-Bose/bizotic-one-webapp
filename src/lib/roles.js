// Pure, client-safe role helpers. No server-only imports (next/headers, etc.).
// Client components can import from here without pulling server code into
// the browser bundle.

export const ADMIN_ROLES = ['admin', 'sub-admin']

export function isAdmin(user) {
  if (!user) return false
  return ADMIN_ROLES.includes(user.role)
}
