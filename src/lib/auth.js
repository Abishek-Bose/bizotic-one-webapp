import { cookies } from 'next/headers'
import { verifyToken } from '@/lib/jwt'
import prisma from '@/lib/prisma'

export async function getAuthUser() {
  const cookieStore = await cookies()
  const token = cookieStore.get('token')?.value
  if (!token) return null
  const payload = verifyToken(token)
  if (!payload) return null

  // Sprint 3: server-side JWT revocation. Every token issued after Sprint 3
  // carries a `tv` claim. We re-read the row's tokenVersion on each call and
  // reject the token if the user's tokenVersion has been bumped (logout,
  // password reset, password change, admin force-logout). For DB blips the
  // existing behaviour was fail-open; we keep that for the legacy-backfill
  // branch but fail-closed for tv mismatches we can confirm — that's the
  // only branch with a known wrong answer.
  //
  // Tokens issued BEFORE Sprint 3 carry no `tv`. We accept them until they
  // expire naturally (max 30 days) so this rollout doesn't force a forced
  // re-login wave.
  const hasTv = typeof payload.tv === 'number'

  if (payload.id && (hasTv || !payload.organizationId)) {
    try {
      const dbUser = await prisma.user.findUnique({
        where: { id: payload.id },
        select: { organizationId: true, orgRole: true, tokenVersion: true },
      })
      if (hasTv) {
        // Token claims a tv but the user is gone, or tv was bumped — revoke.
        if (!dbUser || dbUser.tokenVersion !== payload.tv) return null
      }
      // Migration window: tokens issued before multi-tenancy don't carry
      // organizationId/orgRole. Backfill from the DB so existing sessions keep
      // working without a forced re-login. Fresh logins already include these,
      // so this branch only matters for legacy rows.
      if (dbUser && !payload.organizationId) {
        payload.organizationId = dbUser.organizationId
        payload.orgRole = dbUser.orgRole
      }
    } catch {
      // DB unreachable. For the tv check this is a defensibility tradeoff:
      // fail-closed (return null) would lock everyone out on a transient
      // Neon hiccup; fail-open lets a determined attacker DoS the DB to
      // bypass revocation. We pick fail-open because the threat model here
      // is internal team users, and availability wins. Logout-then-DB-blip
      // is a transient window, not a persistent bypass.
    }
  }

  return payload
}

// Re-export pure helpers for convenience in server files. Client components
// must import these directly from '@/lib/roles' — importing from '@/lib/auth'
// drags the server-only `cookies()` call into the client bundle.
export { ADMIN_ROLES, isAdmin } from '@/lib/roles'
