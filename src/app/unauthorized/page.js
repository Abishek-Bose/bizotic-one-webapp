'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

// 403 from the proxy is most often a stale-JWT-role situation: the user's
// role changed in the DB after they logged in, so the cookie still carries
// the old role. Hitting /api/auth/me triggers the auto-refresh in that
// route — when the DB role drifts from the JWT, the cookie is re-signed.
// We try that here once on mount; if the role really did change, the user
// can click the dashboard link below and the proxy will let them through.
export default function UnauthorizedPage() {
  const [refreshed, setRefreshed] = useState(false)
  const [user, setUser] = useState(null)

  useEffect(() => {
    let cancelled = false
    fetch('/api/auth/me')
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (cancelled) return
        if (d?.user) setUser(d.user)
        setRefreshed(true)
      })
      .catch(() => { if (!cancelled) setRefreshed(true) })
    return () => { cancelled = true }
  }, [])

  const dashboardHref =
    user?.role === 'admin' || user?.role === 'sub-admin' ? '/admin/dashboard' :
    user?.role === 'bdm' ? '/bdm/dashboard' :
    user?.role === 'team_leader' ? '/leader/dashboard' :
    user?.role === 'team_member' ? '/member/dashboard' :
    null

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--background)] dark:bg-[var(--card-bg)] px-4">
      <div className="text-center max-w-md">
        <p className="text-5xl font-bold text-zinc-300 dark:text-[var(--foreground)]">403</p>
        <h1 className="mt-4 text-xl font-bold" style={{ color: 'var(--foreground)' }}>Access Denied</h1>
        <p className="mt-2 text-sm text-[var(--gray-500)]">You don&apos;t have permission to view this page.</p>
        {refreshed && user && (
          <p className="mt-3 text-xs text-[var(--gray-500)]">
            Session refreshed for <strong className="text-[var(--foreground)]">{user.name}</strong> ({user.role}).
            If your role just changed, try the dashboard link below.
          </p>
        )}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          {dashboardHref && (
            <Link
              href={dashboardHref}
              className="inline-block rounded-lg bg-[var(--primary)] px-5 py-2.5 text-sm font-medium text-white hover:bg-[var(--primary-hover)]"
            >
              Go to Dashboard
            </Link>
          )}
          <Link
            href="/login"
            className="inline-block rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-5 py-2.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--background)]"
          >
            Back to Login
          </Link>
        </div>
      </div>
    </div>
  )
}
