'use client'

// Sticky red banner shown whenever the current JWT carries a supportSession
// claim — i.e. a Bizotic operator is impersonating a customer user. Visible
// on every staff page (DashboardShell) AND the client portal (PortalNav).
// The "End session" button calls /api/platform/view-as/end which swaps the
// cookie back to the operator's own token and bounces them to /platform.
import { useState, useEffect } from 'react'
import { useUser } from './UserContext'

function fmtRemaining(ms) {
  if (ms <= 0) return 'expired'
  const m = Math.floor(ms / 60000)
  const s = Math.floor((ms % 60000) / 1000)
  return `${m}m ${String(s).padStart(2, '0')}s`
}

export default function SupportSessionBanner() {
  const { user } = useUser()
  const session = user?.supportSession
  const [now, setNow] = useState(() => Date.now())
  const [ending, setEnding] = useState(false)

  useEffect(() => {
    if (!session?.expiresAt) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [session?.expiresAt])

  if (!session?.operatorId) return null

  const expiresAt = Number(session.expiresAt) || 0
  const remaining = expiresAt - now

  async function endSession() {
    if (ending) return
    setEnding(true)
    try {
      const res = await fetch('/api/platform/view-as/end', { method: 'POST' })
      const data = await res.json().catch(() => ({}))
      window.location.href = data?.redirect || '/platform/customers'
    } catch {
      setEnding(false)
    }
  }

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: 'sticky', top: 0, zIndex: 100,
        background: '#b91c1c', color: 'white',
        padding: '8px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        fontSize: 13, fontWeight: 500,
      }}
    >
      <span>
        <strong>Support session active</strong> — viewing as <strong>{user?.email}</strong> on behalf of{' '}
        <strong>{session.operatorEmail || 'platform operator'}</strong>. Actions are logged.
      </span>
      <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ opacity: 0.9 }}>Expires in {fmtRemaining(remaining)}</span>
        <button
          type="button"
          onClick={endSession}
          disabled={ending}
          style={{
            background: 'white', color: '#b91c1c', border: 'none',
            padding: '4px 12px', borderRadius: 4, cursor: ending ? 'wait' : 'pointer',
            fontWeight: 600, fontSize: 12,
          }}
        >
          {ending ? 'Ending…' : 'End session'}
        </button>
      </span>
    </div>
  )
}
