'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Calculator, AlertTriangle, CheckCircle2, Clock, FileText, Ban, Bell, RefreshCw } from 'lucide-react'
import PageHeader from '@/components/PageHeader'

// Map our internal filingType enum back to the label / sidebar URL the user knows.
const FILING_DISPLAY = {
  GSTR1:           { label: 'GSTR1 Filling',           href: '/admin/tasks?category=GSTR1+Filling' },
  GSTR1_QRMP:      { label: 'GSTR1 (QRMP)',            href: '/admin/tasks?category=GSTR1(QRMP)' },
  GSTR3B:          { label: 'GSTR3B Filling',          href: '/admin/tasks?category=GSTR3B+Filling' },
  GSTR3B_QRMP:     { label: 'GSTR3B (QRMP)',           href: '/admin/tasks?category=GSTR3B(QRMP)' },
  GST_COMPOSITION: { label: 'GST Composition Filling', href: '/admin/tasks?category=GST+Composition+Filling' },
  GSTR9:           { label: 'GSTR 9',                  href: '/admin/tasks?category=GSTR+9' },
  GSTR9C:          { label: 'GSTR 9C',                 href: '/admin/tasks?category=GSTR+9C' },
  TDS_GST:         { label: 'TDS-GST',                 href: '/admin/tasks?category=TDS-GST' },
}

// Order to render the filing cards in.
const FILING_ORDER = [
  'GSTR1', 'GSTR1_QRMP', 'GSTR3B', 'GSTR3B_QRMP',
  'GST_COMPOSITION', 'GSTR9', 'GSTR9C', 'TDS_GST',
]

function StatPill({ count, label, className = '' }) {
  return (
    <div className={`flex items-center justify-between rounded-md px-2 py-1 text-xs ${className}`}>
      <span>{label}</span>
      <span className="font-bold tabular-nums">{count}</span>
    </div>
  )
}

function FilingCard({ filingType, stats }) {
  const meta = FILING_DISPLAY[filingType]
  if (!meta) return null
  const urgent = (stats.overdue || 0) + (stats.dueThisWeek || 0)
  return (
    <Link href={meta.href}
      className="group flex flex-col gap-3 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] p-4 transition hover:border-[var(--primary)] hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-sm font-bold text-[var(--foreground)] group-hover:text-[var(--primary)]">
            {meta.label}
          </div>
          <div className="mt-0.5 text-xs text-[var(--gray-500)]">{stats.total} entries total</div>
        </div>
        {urgent > 0 && (
          <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700 dark:bg-red-950 dark:text-red-300">
            {urgent} urgent
          </span>
        )}
      </div>
      <div className="grid grid-cols-2 gap-1">
        <StatPill count={stats.dueThisWeek || 0} label="Due ≤7 days" className="bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300" />
        <StatPill count={stats.overdue || 0} label="Overdue" className="bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300" />
        <StatPill count={stats.pending || 0} label="Pending" className="bg-[var(--background)] text-[var(--gray-500)]" />
        <StatPill count={stats.filedThisMonth || 0} label="Filed (MTD)" className="bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-300" />
      </div>
    </Link>
  )
}

function WorkflowCard({ title, href, icon: Icon, total, breakdown, accent }) {
  return (
    <Link href={href}
      className="group flex flex-col gap-3 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] p-4 transition hover:border-[var(--primary)] hover:shadow-md"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-bold text-[var(--foreground)] group-hover:text-[var(--primary)]">
          <Icon size={16} className={accent} />
          {title}
        </div>
        <span className="rounded-full bg-[var(--background)] px-2 py-0.5 text-xs text-[var(--gray-500)]">
          {total ?? 0}
        </span>
      </div>
      {breakdown && breakdown.length > 0 && (
        <div className="space-y-1 text-xs text-[var(--gray-500)]">
          {breakdown.map(b => (
            <div key={b.label} className="flex items-center justify-between">
              <span>{b.label}</span>
              <span className="font-semibold tabular-nums text-[var(--foreground)]">{b.count}</span>
            </div>
          ))}
        </div>
      )}
    </Link>
  )
}

export default function GstOverviewPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')

  async function load() {
    setLoading(true)
    setErr('')
    try {
      const res = await fetch('/api/gst/overview')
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

  // Roll-ups across all filing types so the user has a one-line summary.
  const filings = data?.filings || {}
  const totals = Object.values(filings).reduce(
    (acc, s) => ({
      total: acc.total + (s.total || 0),
      pending: acc.pending + (s.pending || 0),
      overdue: acc.overdue + (s.overdue || 0),
      dueThisWeek: acc.dueThisWeek + (s.dueThisWeek || 0),
      filedThisMonth: acc.filedThisMonth + (s.filedThisMonth || 0),
    }),
    { total: 0, pending: 0, overdue: 0, dueThisWeek: 0, filedThisMonth: 0 },
  )

  const reg = data?.registration || {}
  const cancel = data?.cancel || {}
  const form10 = data?.form10 || {}
  const suspend = data?.suspend || {}
  const notice = data?.notice || {}

  return (
    <div className="space-y-6">
      <PageHeader breadcrumb={['Home', 'GST', 'Overview']} title="GST Overview">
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

      {/* Top summary strip — totals across all filing types */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
        <div className="rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] p-4">
          <div className="text-xs font-medium text-[var(--gray-500)]">Total filing entries</div>
          <div className="mt-1 text-2xl font-bold text-[var(--foreground)] tabular-nums">{totals.total}</div>
        </div>
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/30">
          <div className="text-xs font-medium text-amber-700 dark:text-amber-300 flex items-center gap-1">
            <Clock size={12} /> Due in 7 days
          </div>
          <div className="mt-1 text-2xl font-bold text-amber-700 dark:text-amber-300 tabular-nums">
            {totals.dueThisWeek}
          </div>
        </div>
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/30">
          <div className="text-xs font-medium text-red-700 dark:text-red-300 flex items-center gap-1">
            <AlertTriangle size={12} /> Overdue
          </div>
          <div className="mt-1 text-2xl font-bold text-red-700 dark:text-red-300 tabular-nums">
            {totals.overdue}
          </div>
        </div>
        <div className="rounded-lg border border-green-200 bg-green-50 p-4 dark:border-green-900 dark:bg-green-950/30">
          <div className="text-xs font-medium text-green-700 dark:text-green-300 flex items-center gap-1">
            <CheckCircle2 size={12} /> Filed (this month)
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

      {/* Filing-type cards */}
      <div>
        <h3 className="mb-2 text-sm font-bold text-[var(--foreground)]">Filings</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {FILING_ORDER.map(t => (
            <FilingCard key={t} filingType={t} stats={filings[t] || { total: 0 }} />
          ))}
        </div>
      </div>

      {/* Workflow trackers */}
      <div>
        <h3 className="mb-2 text-sm font-bold text-[var(--foreground)]">Workflows</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <WorkflowCard
            title="GST Registration"
            href="/admin/tasks?category=GST+Registration"
            icon={Calculator}
            accent="text-blue-600"
            total={reg.total}
            breakdown={[
              { label: 'Pending', count: reg.PENDING || 0 },
              { label: 'ARN generated', count: reg.ARN_GENERATED || 0 },
              { label: 'Approved', count: reg.APPROVED || 0 },
              { label: 'Rejected', count: reg.REJECTED || 0 },
              { label: 'Clarification sought', count: reg.CLARIFICATION_SOUGHT || 0 },
            ]}
          />
          <WorkflowCard
            title="GST Cancel"
            href="/admin/tasks?category=GST+Cancel"
            icon={Ban}
            accent="text-red-600"
            total={cancel.total}
            breakdown={[
              { label: 'Requested', count: cancel.REQUESTED || 0 },
              { label: 'ARN generated', count: cancel.ARN_GENERATED || 0 },
              { label: 'Cancelled', count: cancel.CANCELLED || 0 },
              { label: 'Rejected', count: cancel.REJECTED || 0 },
              { label: 'Revoked', count: cancel.REVOKED || 0 },
            ]}
          />
          <WorkflowCard
            title="GST Form 10"
            href="/admin/tasks?category=Form+10"
            icon={FileText}
            accent="text-purple-600"
            total={form10.total}
            breakdown={[
              { label: 'Pending', count: form10.PENDING || 0 },
              { label: 'Filed', count: form10.FILED || 0 },
              { label: 'Approved', count: form10.APPROVED || 0 },
              { label: 'Rejected', count: form10.REJECTED || 0 },
            ]}
          />
          <WorkflowCard
            title="GST Suspend"
            href="/admin/tasks?category=GST+Suspend"
            icon={Ban}
            accent="text-amber-600"
            total={suspend.total}
            breakdown={[]}
          />
          <WorkflowCard
            title="GST Notice"
            href="/admin/tasks?category=GST+Notice"
            icon={Bell}
            accent="text-orange-600"
            total={notice.total}
            breakdown={[]}
          />
          <WorkflowCard
            title="Search Taxpayer"
            href="/admin/gst-taxpayer"
            icon={Calculator}
            accent="text-indigo-600"
            total={null}
            breakdown={[]}
          />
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
