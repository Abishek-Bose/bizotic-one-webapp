'use client'

import { useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
import { Calculator, AlertTriangle, CheckCircle2, FileText, Ban, Bell, RefreshCw } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import { useUser } from '@/components/UserContext'

// Map our internal filingType enum back to the label the user sees.
// `slug` is appended to the role-specific tasks URL at render time so this
// page works for admin, sub-admin, BDM, leader, and team-member alike.
const FILINGS = [
  { type: 'GSTR1',           label: 'GSTR1 Filling',            slug: 'GSTR1+Filling' },
  { type: 'GSTR1_QRMP',      label: 'GSTR1 (QRMP)',             slug: 'GSTR1(QRMP)' },
  { type: 'GSTR3B',          label: 'GSTR3B Filling',           slug: 'GSTR3B+Filling' },
  { type: 'GSTR3B_QRMP',     label: 'GSTR3B (QRMP)',            slug: 'GSTR3B(QRMP)' },
  { type: 'GST_COMPOSITION', label: 'GST Composition Filling',  slug: 'GST+Composition+Filling' },
  { type: 'GSTR9',           label: 'GSTR 9',                   slug: 'GSTR+9' },
  { type: 'GSTR9C',          label: 'GSTR 9C',                  slug: 'GSTR+9C' },
  { type: 'TDS_GST',         label: 'TDS-GST',                  slug: 'TDS-GST' },
]

// Maps a user's role to the URL prefix where their tasks page lives. Each
// role group has its own /tasks page; admin and sub-admin share /admin/tasks.
function tasksPrefixForRole(role) {
  switch (role) {
    case 'admin':
    case 'sub-admin':  return '/admin'
    case 'bdm':        return '/bdm'
    case 'team_leader':return '/leader'
    case 'team_member':return '/member'
    default:           return '/admin'
  }
}

function StatPill({ count, label, className = '' }) {
  return (
    <div className={`flex items-center justify-between rounded-md px-2 py-1 text-xs ${className}`}>
      <span>{label}</span>
      <span className="font-bold tabular-nums">{count}</span>
    </div>
  )
}

function FilingCard({ filing, stats, hrefBase }) {
  return (
    <Link href={`${hrefBase}/tasks?category=${filing.slug}`}
      className="group flex flex-col gap-3 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] p-4 transition hover:border-[var(--primary)] hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-sm font-bold text-[var(--foreground)] group-hover:text-[var(--primary)]">
            {filing.label}
          </div>
          <div className="mt-0.5 text-xs text-[var(--gray-500)]">{stats.total} entries total</div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-1">
        <StatPill count={stats.pending || 0} label="Pending" className="bg-[var(--background)] text-[var(--gray-500)]" />
        <StatPill count={stats.filedThisMonth || 0} label="Filed" className="bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-300" />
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
  const { user } = useUser()
  const hrefBase = useMemo(() => tasksPrefixForRole(user?.role), [user?.role])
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

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] p-4">
          <div className="text-xs font-medium text-[var(--gray-500)]">Total filing entries</div>
          <div className="mt-1 text-2xl font-bold text-[var(--foreground)] tabular-nums">{totals.total}</div>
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

      <div>
        <h3 className="mb-2 text-sm font-bold text-[var(--foreground)]">Filings</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {FILINGS.map(f => (
            <FilingCard key={f.type} filing={f} hrefBase={hrefBase} stats={filings[f.type] || { total: 0 }} />
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-bold text-[var(--foreground)]">Workflows</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <WorkflowCard
            title="GST Registration"
            href={`${hrefBase}/tasks?category=GST+Registration`}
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
            href={`${hrefBase}/tasks?category=GST+Cancel`}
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
            href={`${hrefBase}/tasks?category=Form+10`}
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
            href={`${hrefBase}/tasks?category=GST+Suspend`}
            icon={Ban}
            accent="text-amber-600"
            total={suspend.total}
            breakdown={[]}
          />
          <WorkflowCard
            title="GST Notice"
            href={`${hrefBase}/tasks?category=GST+Notice`}
            icon={Bell}
            accent="text-orange-600"
            total={notice.total}
            breakdown={[]}
          />
          <WorkflowCard
            title="Search Taxpayer"
            href="/app/gst-taxpayer"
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
