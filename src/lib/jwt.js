import jwt from 'jsonwebtoken'

const SECRET = process.env.JWT_SECRET

// rememberMe=true (default) issues a 30-day token; false issues 1 day so
// the cookie effectively becomes a session token until the next login.
export function signToken(payload, { rememberMe = true } = {}) {
  return jwt.sign(payload, SECRET, { expiresIn: rememberMe ? '30d' : '1d' })
}

export function verifyToken(token) {
  try {
    const decoded = jwt.verify(token, SECRET)
    // Reject client-portal tokens on the staff lane — a portal token must never
    // authenticate a staff route. (Portal tokens carry aud: 'portal'.)
    if (decoded && decoded.aud === 'portal') return null
    return decoded
  } catch {
    return null
  }
}