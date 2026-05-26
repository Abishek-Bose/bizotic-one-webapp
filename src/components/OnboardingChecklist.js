'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { CheckCircle2, X } from 'lucide-react'

// First-run setup checklist shown in the dashboard shell until every step is
// complete or the user dismisses it. Steps are derived from live data via
// /api/onboarding/checklist.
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
  const total = data.steps.length
  const percent = Math.round((doneCount / total) * 100)

  async function dismiss() {
    setHidden(true)
    fetch('/api/onboarding/checklist/dismiss', { method: 'POST' }).catch(() => {})
  }

  return (
    <div className="mx-3 mt-3 rounded-xl border border-(--card-border) bg-(--card-bg) p-4 md:mx-5">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-foreground">Finish setting up your firm</h3>
          <p className="mt-0.5 text-xs text-(--body-color)">
            {doneCount} of {total} done
          </p>
        </div>
        <button
          type="button"
          onClick={dismiss}
          className="-mr-1 -mt-1 flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-(--gray-500) transition-colors hover:bg-(--light-300) hover:text-foreground"
          aria-label="Dismiss checklist"
        >
          <X size={16} />
        </button>
      </div>
      <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-(--light-500)">
        <div
          className="h-full rounded-full bg-primary transition-all duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        {data.steps.map((s) => {
          const Content = (
            <>
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full ${
                  s.done ? 'bg-(--success-light) text-(--success)' : 'bg-(--light-500) text-(--gray-500)'
                }`}
              >
                {s.done ? <CheckCircle2 size={12} /> : <span className="text-xs">·</span>}
              </span>
              <span className={s.done ? 'line-through text-(--gray-500)' : 'text-foreground'}>{s.label}</span>
            </>
          )
          return s.done ? (
            <div
              key={s.key}
              className="flex items-center gap-2 rounded-lg border border-(--card-border) bg-(--light-300) px-3 py-2 text-sm opacity-70"
            >
              {Content}
            </div>
          ) : (
            <Link
              key={s.key}
              href={s.href}
              className="flex items-center gap-2 rounded-lg border border-(--card-border) bg-(--card-bg) px-3 py-2 text-sm transition-colors hover:border-primary hover:bg-(--light-300)"
            >
              {Content}
            </Link>
          )
        })}
      </div>
    </div>
  )
}
