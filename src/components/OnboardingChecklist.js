'use client'

import { useEffect, useState } from 'react'

// First-run setup checklist shown in the dashboard shell until every step is
// complete or the user dismisses it. Steps are derived from live data.
export default function OnboardingChecklist() {
  const [data, setData] = useState(null)
  const [hidden, setHidden] = useState(false)

  useEffect(() => {
    fetch('/api/onboarding/checklist')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d && !d.error) setData(d) })
      .catch(() => {})
  }, [])

  if (hidden || !data || data.dismissed || data.allDone) return null

  const doneCount = data.steps.filter((s) => s.done).length

  async function dismiss() {
    setHidden(true)
    fetch('/api/onboarding/checklist/dismiss', { method: 'POST' }).catch(() => {})
  }

  return (
    <div className="mx-3 mt-3 rounded-xl border p-4 md:mx-5"
      style={{ borderColor: 'var(--border)', background: 'var(--card-bg)' }}>
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>Finish setting up your firm</h3>
          <p className="text-xs" style={{ color: 'var(--muted-foreground)' }}>{doneCount} of {data.steps.length} done</p>
        </div>
        <button onClick={dismiss} className="text-xs" style={{ color: 'var(--muted-foreground)' }}>Dismiss</button>
      </div>
      <div className="flex flex-wrap gap-2">
        {data.steps.map((s) => (
          <a key={s.key} href={s.done ? undefined : s.href}
            className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${s.done ? 'opacity-60' : 'hover:border-blue-400'}`}
            style={{ borderColor: 'var(--border)', color: 'var(--foreground)' }}>
            <span className={`flex h-5 w-5 items-center justify-center rounded-full text-xs ${s.done ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-200 text-slate-500'}`}>
              {s.done ? '✓' : '·'}
            </span>
            <span className={s.done ? 'line-through' : ''}>{s.label}</span>
          </a>
        ))}
      </div>
    </div>
  )
}
