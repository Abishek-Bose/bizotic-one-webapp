// Bizotic platform-operator console — bare layout. Deliberately does NOT use
// DashboardShell (which is built around the per-tenant org context). Operators
// don't have a tenant; they look down across all of them.
import Link from 'next/link'
import { getAuthUser } from '@/lib/auth'
import { redirect } from 'next/navigation'
import EndSupportSessionButton from '@/components/EndSupportSessionButton'

export const metadata = { title: 'Bizotic Platform' }

export default async function PlatformLayout({ children }) {
  const user = await getAuthUser()
  if (!user) redirect('/login')
  const isOperator = user.role === 'platform_owner'
  const inSupport = !!user.supportSession
  if (!isOperator && !inSupport) redirect('/unauthorized')

  // If the user is in a support session, the only useful action here is to
  // end it — surface that as a standalone page, do NOT render the operator
  // console (they don't have operator permissions in this session).
  if (inSupport) {
    return (
      <div style={{ minHeight: '100vh', background: '#0f172a', color: 'white', fontFamily: 'system-ui, sans-serif' }}>
        <main style={{ maxWidth: 720, margin: '0 auto', padding: 48 }}>
          <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 12 }}>Support session in progress</h1>
          <p style={{ opacity: 0.8, marginBottom: 24 }}>
            You are currently viewing the app as <strong>{user.email}</strong>. End the session to return to the
            operator console.
          </p>
          <EndSupportSessionButton />
        </main>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: 'system-ui, sans-serif', color: '#0f172a' }}>
      <header style={{ background: '#0f172a', color: 'white', padding: '12px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          <strong style={{ fontSize: 16 }}>Bizotic Platform</strong>
          <nav style={{ display: 'flex', gap: 16, fontSize: 14 }}>
            <Link href="/platform/customers" style={{ color: 'white' }}>Customers</Link>
            <Link href="/platform/audit" style={{ color: 'white' }}>Audit log</Link>
          </nav>
        </div>
        <div style={{ fontSize: 13, opacity: 0.85 }}>{user.email}</div>
      </header>
      <main style={{ maxWidth: 1280, margin: '0 auto', padding: 24 }}>{children}</main>
    </div>
  )
}
