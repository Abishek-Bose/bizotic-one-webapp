import { cookies } from 'next/headers'
import { verifyToken } from '@/lib/jwt'
import prisma from '@/lib/prisma'

export async function getAuthUser() {
  const cookieStore = await cookies()
  const token = cookieStore.get('token')?.value
  if (!token) return null
  const payload = verifyToken(token)
  if (!payload) return null

  // Migration window: tokens issued before multi-tenancy don't carry
  // organizationId/orgRole. Backfill from the DB so existing sessions keep
  // working without a forced re-login. Fresh logins already include these, so
  // this DB lookup only runs for legacy tokens (until they expire/re-login).
  if (payload.id && !payload.organizationId) {
    try {
      const dbUser = await prisma.user.findUnique({
        where: { id: payload.id },
        select: { organizationId: true, orgRole: true },
      })
      if (dbUser) {
        payload.organizationId = dbUser.organizationId
        payload.orgRole = dbUser.orgRole
      }
    } catch {
      // Fall through with what we have; tenant queries will surface the issue.
    }
  }
  return payload
}

// Re-export pure helpers for convenience in server files. Client components
// must import these directly from '@/lib/roles' — importing from '@/lib/auth'
// drags the server-only `cookies()` call into the client bundle.
export { ADMIN_ROLES, isAdmin } from '@/lib/roles'
