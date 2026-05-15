'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Building2, AlertTriangle, CheckCircle2, RefreshCw, UserCheck, FileText,
  Coins, Briefcase, BriefcaseBusiness, XCircle, CalendarClock, ScrollText,
} from 'lucide-react'
import PageHeader from '@/components/PageHeader'

// Each MCA sub-category gets a card. Order matches the sidebar.
const MCA_CARDS = [
  {
    key: 'Company Incorporation Forms',
    label: 'Company Incorporation Forms',
    href: '/admin/tasks?category=Company+Incorporation+Forms',
    icon: Building2,
    accent: 'text-blue-600',
  },
  {
    key: 'Director & KYC Forms',
    label: 'Director & KYC Forms',
    href: '/admin/tasks?category=Director+%26+KYC+Forms',
    icon: UserCheck,
    accent: 'text-emerald-600',
  },
  {
    key: 'Annual Filing Forms',
    label: 'Annual Filing Forms',
    href: '/admin/tasks?category=Annual+Filing+Forms',
    icon: FileText,
    accent: 'text-purple-600',
  },
  {
    key: 'Charge & Loan Related',
    label: 'Charge & Loan Related',
    href: '/admin/tasks?category=Charge+%26+Loan+Related',
    icon: Coins,
    accent: 'text-amber-600',
  },
  {
    key: 'Share & Capital Related',
    label: 'Share & Capital Related',
    href: '/admin/tasks?category=Share+%26+Capital+Related',
    icon: ScrollText,
    accent: 'text-indigo-600',
  },
  {
    key: 'LLP Forms',
    label: 'LLP Forms',
    href: '/admin/tasks?category=LLP+Forms',
    icon: Briefcase,
    accent: 'text-cyan-600',
  },
  {
    key: 'Closure / Strike Off',
    label: 'Closure / Strike Off',
    href: '/admin/tasks?category=Closure+%2F+Strike+Off',
    icon: XCircle,
    accent: 'text-red-600',
  },
  {
    key: 'Event Based Forms',
    label: 'Event Based Forms',
    href: '/admin/tasks?category=Event+Based+Forms',
    icon: CalendarClock,
    accent: 'text-orange-600',
  },
]

function StatPill({ count, label, className = '' }) {
  return (
    <div className={`flex items-center justify-between rounded-md px-2 py-1 text-xs ${className}`}>
      <span>{label}</span>
      <span className="font-bold tabular-nums">{count}</span>
    </div>
  )
}

function McaCard({ meta, stats }) {
  const Icon = meta.icon
  return (
    <Link href={meta.href}
      className="group flex flex-col gap-3 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] p-4 transition hover:border-[var(--primary)] hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <Icon size={16} className={meta.accent} />
          <div>
            <div className="text-sm font-bold text-[var(--foreground)] group-hover:text-[var(--primary)]">
              {meta.label}
            </div>
            <div className="mt-0.5 text-xs text-[var(--gray-500)]">{stats.total} entries total</div>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-1">
        <StatPill count={stats.pending || 0} label="Pending" className="bg-[var(--background)] text-[var(--gray-500)]" />
        <StatPill count={stats.filedThisMonth || 0} label="Filed (mo.)" className="bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-300" />
      </div>
    </Link>
  )
}

export default function McaOverviewPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')

  async function load() {
    setLoading(true)
    setErr('')
    try {
      const res = await fetch('/api/mca/overview')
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

  useEffect(() => { load() }, [])

  const categories = data?.categories || {}

  // Roll-up across all MCA sub-categories — drives the top summary strip.
  const totals = Object.values(categories).reduce(
    (acc, s) => ({
      total: acc.total + (s.total || 0),
      pending: acc.pending + (s.pending || 0),
      filled: acc.filled + (s.filled || 0),
      filedThisMonth: acc.filedThisMonth + (s.filedThisMonth || 0),
    }),
    { total: 0, pending: 0, filled: 0, filedThisMonth: 0 },
  )

  return (
    <div className="space-y-6">
      <PageHeader breadcrumb={['Home', 'MCA', 'Overview']} title="MCA Overview">
        <Link
          href="/admin/mca-log"
          className="flex items-center gap-2 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)]"
        >
          <BriefcaseBusiness size={14} />
          MCA Log
        </Link>
        <button
          onClick={load}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)] disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          {loading ? 'Loading…' : 'Refresh'}
        </button>
      </PageHeader>

      {err && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          <AlertTriangle size={15} className="mt-0.5 shrink-0" />
          <span>{err}</span>
        </div>
      )}

      {/* Top summary strip — totals across all MCA sub-categories */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] p-4">
          <div className="text-xs font-medium text-[var(--gray-500)]">Total MCA entries</div>
          <div className="mt-1 text-2xl font-bold text-[var(--foreground)] tabular-nums">{totals.total}</div>
        </div>
        <div className="rounded-lg border border-green-200 bg-green-50 p-4 dark:border-green-900 dark:bg-green-950/30">
          <div className="text-xs font-medium text-green-700 dark:text-green-300 flex items-center gap-1">
            <CheckCircle2 size={12} /> Filled (this month)
          </div>
          <div className="mt-1 text-2xl font-bold text-green-700 dark:text-green-300 tabular-nums">
            {totals.filedThisMonth}
          </div>
        </div>
        <div className="rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] p-4">
          <div className="text-xs font-medium text-[var(--gray-500)]">Pending</div>
          <div className="mt-1 text-2xl font-bold text-[var(--foreground)] tabular-nums">{totals.pending}</div>
        </div>
      </div>

      {/* One card per MCA sub-category */}
      <div>
        <h3 className="mb-2 text-sm font-bold text-[var(--foreground)]">Sub-categories</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {MCA_CARDS.map(meta => (
            <McaCard key={meta.key} meta={meta} stats={categories[meta.key] || { total: 0 }} />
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
