import DashboardShell from '@/components/DashboardShell'
import { getAuthUser } from '@/lib/auth'

// Shared route group — pages here are accessible to any authenticated user
// whose role holds the relevant permission. We resolve the role server-side
// from the JWT cookie so the shell paints the correct sidebar on first
// render. Without this, /app/* pages fall back to the admin sidebar until
// /api/auth/me resolves on the client, which makes BDM users briefly see
// the admin UI before it flips — looks like "two different UIs".
export const metadata = {
  title: 'Bizotic',
}

export default async function SharedAppLayout({ children }) {
  const user = await getAuthUser()
  return <DashboardShell role={user?.role || 'admin'}>{children}</DashboardShell>
}
