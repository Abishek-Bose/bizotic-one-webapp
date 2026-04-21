import { cookies } from 'next/headers'
import { verifyToken } from '@/lib/jwt'

export async function getAuthUser() {
  const cookieStore = await cookies()
  const token = cookieStore.get('token')?.value
  if (!token) return null
  return verifyToken(token)
}

// Re-export pure helpers for convenience in server files. Client components
// must import these directly from '@/lib/roles' — importing from '@/lib/auth'
// drags the server-only `cookies()` call into the client bundle.
export { ADMIN_ROLES, isAdmin } from '@/lib/roles'
