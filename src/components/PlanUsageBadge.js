'use client'

import { useEffect, useState } from 'react'

// Compact plan + usage chip shown in the dashboard shell. Reads
// /api/billing/usage. Silent if usage can't be loaded.
export default function PlanUsageBadge() {
  const [usage, setUsage] = useState(null)

  useEffect(() => {
    let active = true
    fetch('/api/billing/usage')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (active && d && !d.error) setUsage(d) })
      .catch(() => {})
    return () => { active = false }
  }, [])

  if (!usage) return null

  const fmt = (n) => (n === -1 ? '∞' : n)
  const credits = usage.gstCredits.limit === -1
    ? '∞'
    : `${usage.gstCredits.remaining}${usage.gstCredits.overage ? ` (+${usage.gstCredits.overage} over)` : ''}`
  const overdrawn = usage.gstCredits.limit !== -1 && usage.gstCredits.remaining <= 0

  return (
    <div className="flex flex-wrap items-center gap-2 px-3 py-1.5 text-xs md:px-5"
      style={{ color: 'var(--muted-foreground, #6b7280)' }}>
      <span className="rounded-full px-2 py-0.5 font-semibold"
        style={{ background: 'var(--primary, #2563eb)', color: '#fff' }}>
        {usage.plan}
      </span>
      {usage.status === 'TRIALING' && (
        <span className="rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-700">Trial</span>
      )}
      <span>Seats {usage.users.used}/{fmt(usage.users.limit)}</span>
      <span aria-hidden>·</span>
      <span className={overdrawn ? 'font-medium text-red-600' : ''}>
        GST credits {credits}
      </span>
    </div>
  )
}
