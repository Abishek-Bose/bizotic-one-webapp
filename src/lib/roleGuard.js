import { NextResponse } from 'next/server'
import { getAuthUser } from '@/lib/auth'

/**
 * Role-based route guard. Wraps a route handler and checks
 * that the authenticated user has one of the allowed roles.
 *
 * @param {string[]} allowedRoles - Roles that can access this route
 * @param {Function} handler - (req, context, user) => Response
 * @returns {Function} Next.js route handler
 */
export function withRoles(allowedRoles, handler) {
  return async (req, context) => {
    try {
      const user = await getAuthUser()
      if (!user) {
        return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
      }

      // Sub-admin mirrors admin: if admin is allowed, sub-admin is too.
      const effective = allowedRoles.includes('admin') && !allowedRoles.includes('sub-admin')
        ? [...allowedRoles, 'sub-admin']
        : allowedRoles
      if (!effective.includes(user.role)) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
      }

      return handler(req, context, user)
    } catch {
      return NextResponse.json({ error: 'Server error' }, { status: 500 })
    }
  }
}
