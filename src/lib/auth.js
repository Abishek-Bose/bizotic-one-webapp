import { cookies } from 'next/headers'
import { verifyToken } from '@/lib/jwt'

export async function getAuthUser() {
  const cookieStore = await cookies()
  const token = cookieStore.get('token')?.value
  if (!token) return null
  return verifyToken(token)
}

// Roles with full admin privileges. Sub-admin mirrors admin so an admin can
// delegate control when they're unavailable.
export const ADMIN_ROLES = ['admin', 'sub-admin']

export function isAdmin(user) {
  if (!user) return false
  return ADMIN_ROLES.includes(user.role)
}
