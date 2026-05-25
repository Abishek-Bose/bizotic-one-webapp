import jwt from 'jsonwebtoken'

const SECRET = process.env.JWT_SECRET

export function signToken(payload) {
  return jwt.sign(payload, SECRET, { expiresIn: '7d' })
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