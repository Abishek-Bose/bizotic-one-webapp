'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { CalendarClock, RefreshCw } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import DateInput from '@/components/DateInput'
import { useToast } from '@/components/Toast'

// Reusable per-category deadline config page for any non-MCA accounting
// section (Income Tax, Audit, Balance Sheet, CA Certificate, GST). Each
// sub-category gets a date picker; setting a date upserts via PUT, clearing
// removes it. The New Task form pre-fills a task's deadline from this.
//
// Props:
//   title       — page title (e.g. "Income Tax Form Deadlines")
//   breadcrumb  — array passed to PageHeader
//   categories  — array of { key, label }; `key` MUST match Task.category

export default function TaskCategoryDeadlinesPage({ title, breadcrumb, categories }) {
  const [map, setMap] = useState({})         // { [category]: 'YYYY-MM-DD' }
  const [loading, setLoading] = useState(true)
  const [savingKey, setSavingKey] = useState('')
  const toast = useToast()

  // Stable string for the request — avoids refetching when the parent
  // re-renders with a fresh array reference.
  const categoriesParam = useMemo(
    () => categories.map(c => c.key).join(','),
    [categories],
  )

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/task-category-deadlines?categories=${encodeURIComponent(categoriesParam)}`)
      const data = await res.json()
      const next = {}
      for (const row of data.deadlines || []) {
        next[row.category] = row.deadline ? String(row.deadline).slice(0, 10) : ''
      }
      setMap(next)
    } catch {
      toast.error('Failed to load deadlines')
    } finally {
      setLoading(false)
    }
  }, [categoriesParam, toast])

  useEffect(() => { load() }, [load])

  async function setDeadline(category, value) {
    // Optimistic update so the date picker reflects the change instantly.
    setMap(prev => ({ ...prev, [category]: value }))
    setSavingKey(category)
    try {
      const res = await fetch('/api/task-category-deadlines', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, deadline: value || null }),
      })
      if (res.ok) toast.success(value ? 'Deadline saved' : 'Deadline cleared')
      else toast.error('Failed to save deadline')
    } catch {
      toast.error('Network error')
    } finally {
      setSavingKey('')
    }
  }

  const configuredCount = Object.values(map).filter(Boolean).length

  return (
    <div className="space-y-6">
      <PageHeader breadcrumb={breadcrumb} title={title}>
        <button
          onClick={load}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--primary-light)] disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </PageHeader>

      <div className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-800 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-300">
        <CalendarClock size={15} className="mt-0.5 shrink-0" />
        <span>
          Set a filing deadline for each form. When a task is created in that category,
          its deadline field pre-fills from here (and stays editable).
          {' '}<strong>{configuredCount}/{categories.length}</strong> configured.
        </span>
      </div>

      {loading ? (
        <div className="card p-8 text-center text-sm text-[var(--gray-500)]">Loading…</div>
      ) : (
        <div className="card overflow-hidden">
          <div className="divide-y divide-[var(--card-border)]">
            {categories.map(c => (
              <div
                key={c.key}
                className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="text-sm text-[var(--foreground)]">{c.label}</span>
                <DateInput
                  value={map[c.key] || ''}
                  onChange={e => setDeadline(c.key, e.target.value)}
                  disabled={savingKey === c.key}
                  className="form-input sm:w-48"
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
