// Client-portal auth — a lane fully separate from staff auth.
//   - distinct cookie:  portal_token   (staff use `token`)
//   - distinct claim:   aud: 'portal'  (staff tokens have no aud and are
//                       rejected here; portal tokens are rejected by the staff
//                       verifyToken in src/lib/jwt.js)
//   - distinct secret:  PORTAL_JWT_SECRET if set, else JWT_SECRET (the audience
//                       claim still separates the lanes when the secret is shared)
//
// A portal session resolves to exactly one client within one organization.
import jwt from 'jsonwebtoken'
import { cookies } from 'next/headers'

const SECRET = process.env.PORTAL_JWT_SECRET || process.env.JWT_SECRET
const COOKIE = 'portal_token'

export function signPortalToken({ portalUserId, clientId, organizationId, email }) {
  return jwt.sign(
    { portalUserId, clientId, organizationId, email },
    SECRET,
    { expiresIn: '7d', audience: 'portal' }
  )
}

// Resolve the portal session from the portal_token cookie. Returns
// { portalUserId, clientId, organizationId, email } or null.
export async function getPortalUser() {
  const store = await cookies()
  const token = store.get(COOKIE)?.value
  if (!token) return null
  try {
    const decoded = jwt.verify(token, SECRET, { audience: 'portal' })
    if (!decoded || decoded.aud !== 'portal' || !decoded.clientId || !decoded.organizationId) return null
    return {
      portalUserId: decoded.portalUserId,
      clientId: decoded.clientId,
      organizationId: decoded.organizationId,
      email: decoded.email,
    }
  } catch {
    return null
  }
}

export const PORTAL_COOKIE = COOKIE

// The double-filter every portal data query must apply — taken from the verified
// token, never from request input.
export function portalScope(portalUser) {
  return { organizationId: portalUser.organizationId, clientId: portalUser.clientId }
}
