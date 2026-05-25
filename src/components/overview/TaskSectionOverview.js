'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react'
import PageHeader from '@/components/PageHeader'

// Generic overview-page renderer for an accounting section that's a bundle
// of task categories (Income Tax, Balance Sheet, CA Certificate, etc.).
//
// Props:
//   title       — page title (e.g. "Income Tax Overview")
//   breadcrumb  — array passed to PageHeader (e.g. ['Home', 'Income Tax', 'Overview'])
//   cards       — array of { key, label, href, icon, accent } — one per sub-category
//                 `key` MUST match the Task.category string used in the DB
//   summaryLabel — what to call the section in the "Total ___ entries" tile (e.g. "Income Tax")
//
// Data comes from /api/tasks/category-stats?categories=<cards keys joined>.

function StatPill({ count, label, className = '' }) {
  return (
    <div className={`flex items-center justify-between rounded-md px-2 py-1 text-xs ${className}`}>
      <span>{label}</span>
      <span className="font-bold tabular-nums">{count}</span>
    </div>
  )
}

function SectionCard({ meta, stats }) {
  const Icon = meta.icon
  return (
    <Link
      href={meta.href}
      className="group flex flex-col gap-3 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] p-4 transition hover:border-[var(--primary)] hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          {Icon && <Icon size={16} className={meta.accent} />}
          <div>
            <div className="text-sm font-bold text-[var(--foreground)] group-hover:text-[var(--primary)]">
              {meta.label}
            </div>
            <div className="mt-0.5 text-xs text-[var(--gray-500)]">{stats.total} tasks total</div>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-1">
        <StatPill
          count={stats.pending || 0}
          label="Pending"
          className="bg-[var(--background)] text-[var(--gray-500)]"
        />
        <StatPill
          count={stats.completedThisMonth || 0}
          label="Done (mo.)"
          className="bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-300"
        />
      </div>
    </Link>
  )
}

export default function TaskSectionOverview({ title, breadcrumb, cards, summaryLabel }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')

  // Memoised so the effect doesn't refire when the parent re-renders.
  const categoriesParam = useMemo(
    () => cards.map(c => c.key).join(','),
    [cards],
  )

  async function load() {
    setLoading(true)
    setErr('')
    try {
      const res = await fetch(`/api/tasks/category-stats?categories=${encodeURIComponent(categoriesParam)}`)
      const json = await res.json()
      if (!res.ok) {
        setErr(json.error || 'Failed to load overview')
        return
      }
      setData(json)
    } catch {
      setErr('Network error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoriesParam])

  const categoryStats = data?.categories || {}
  const totals = Object.values(categoryStats).reduce(
    (acc, s) => ({
      total: acc.total + (s.total || 0),
      pending: acc.pending + (s.pending || 0),
      completed: acc.completed + (s.completed || 0),
      completedThisMonth: acc.completedThisMonth + (s.completedThisMonth || 0),
    }),
    { total: 0, pending: 0, completed: 0, completedThisMonth: 0 },
  )

  return (
    <div className="space-y-6">
      <PageHeader breadcrumb={breadcrumb} title={title}>
        <button
          onClick={load}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)] disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          {loading ? 'Loading…' : 'Refresh'}
        </button>
      </PageHeader>

      <p className="text-sm text-[var(--gray-500)]">
        This is a <span className="font-medium text-[var(--foreground)]">work tracker</span> — it organises your {summaryLabel} work as tasks by category and shows their status. Open a category to view, assign and update its tasks.
      </p>

      {err && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          <AlertTriangle size={15} className="mt-0.5 shrink-0" />
          <span>{err}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] p-4">
          <div className="text-xs font-medium text-[var(--gray-500)]">Total {summaryLabel} entries</div>
          <div className="mt-1 text-2xl font-bold text-[var(--foreground)] tabular-nums">{totals.total}</div>
        </div>
        <div className="rounded-lg border border-green-200 bg-green-50 p-4 dark:border-green-900 dark:bg-green-950/30">
          <div className="text-xs font-medium text-green-700 dark:text-green-300 flex items-center gap-1">
            <CheckCircle2 size={12} /> Completed (this month)
          </div>
          <div className="mt-1 text-2xl font-bold text-green-700 dark:text-green-300 tabular-nums">
            {totals.completedThisMonth}
          </div>
        </div>
        <div className="rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] p-4">
          <div className="text-xs font-medium text-[var(--gray-500)]">Pending</div>
          <div className="mt-1 text-2xl font-bold text-[var(--foreground)] tabular-nums">{totals.pending}</div>
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-bold text-[var(--foreground)]">Sub-categories</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map(meta => (
            <SectionCard key={meta.key} meta={meta} stats={categoryStats[meta.key] || { total: 0 }} />
          ))}
        </div>
      </div>

      {data?.asOf && (
        <p className="text-xs text-[var(--gray-500)]">
          Counts as of {new Date(data.asOf).toLocaleString('en-GB')}.
        </p>
      )}
    </div>
  )
}
