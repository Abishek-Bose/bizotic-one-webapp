'use client'

import { useState, useEffect } from 'react'
import { AlertTriangle, CalendarClock, ClipboardCheck, Users, Activity } from 'lucide-react'
import DashboardGridLayout from '@/components/dashboard/widgets/DashboardGridLayout'
import KpiStatCard from '@/components/dashboard/widgets/KpiStatCard'
import DataTableCard from '@/components/dashboard/widgets/DataTableCard'
import DeadlineHeatmap from '@/components/dashboard/widgets/DeadlineHeatmap'
import PageHeader from '@/components/PageHeader'

// Partner-facing operations dashboard (Phase 8). Composes the three new
// analytics endpoints into one view: KPI strip → per-staff workload →
// 8-week deadline heatmap → top clients at risk.
export default function PracticeOpsDashboardPage() {
  const [ops, setOps] = useState(null)
  const [heatmap, setHeatmap] = useState(null)
  const [atRisk, setAtRisk] = useState(null)
  const [loading, setLoading] = useState(true)
  const [forbidden, setForbidden] = useState(false)

  useEffect(() => {
    async function load() {
      try {
        const [a, b, c] = await Promise.all([
          fetch('/api/analytics/practice-ops'),
          fetch('/api/analytics/deadline-heatmap?weeks=8'),
          fetch('/api/analytics/clients-at-risk?limit=10'),
        ])
        if (a.status === 403 || b.status === 403 || c.status === 403) { setForbidden(true); return }
        const [aj, bj, cj] = await Promise.all([a.json(), b.json(), c.json()])
        setOps(aj); setHeatmap(bj); setAtRisk(cj)
      } catch { /* ignore */ } finally { setLoading(false) }
    }
    load()
  }, [])

  if (forbidden) {
    return (
      <div className="card card-body">
        <h2 className="mb-2 text-base font-bold text-[var(--foreground)]">Not available</h2>
        <p className="text-sm text-[var(--gray-500)]">You don&apos;t have permission to view practice operations analytics. Ask your admin for the <code>analytics.view_team</code> permission.</p>
      </div>
    )
  }

  const k = ops?.kpis || {}

  const workloadRows = (ops?.workload || []).map((w) => ({
    name: w.name,
    role: w.role || '—',
    filingsOverdue: w.filingsOverdue,
    filingsDueThisWeek: w.filingsDueThisWeek,
    filingsPending: w.filingsPending,
    tasksOverdue: w.tasksOverdue,
    tasksDueThisWeek: w.tasksDueThisWeek,
  }))

  const atRiskRows = (atRisk?.clients || []).map((c) => ({
    name: c.clientName,
    code: c.clientShortCode,
    bdm: c.bdm?.name || '—',
    overdueFilings: c.overdueFilings,
    overdueTasks: c.overdueTasks,
    overdueInvoice: `₹${Number(c.overdueInvoiceAmount || 0).toLocaleString('en-IN')}`,
    score: c.score,
  }))

  return (
    <DashboardGridLayout
      header={
        <PageHeader breadcrumb={['Home', 'Dashboard', 'Practice Ops']} title="Practice Operations" />
      }
      kpis={
        <>
          <KpiStatCard label="Filings overdue" value={loading ? '…' : (k.filingsOverdue ?? 0)} icon={AlertTriangle} />
          <KpiStatCard label="Filings due this week" value={loading ? '…' : (k.filingsDueThisWeek ?? 0)} icon={CalendarClock} />
          <KpiStatCard label="Tasks overdue" value={loading ? '…' : (k.tasksOverdue ?? 0)} icon={Activity} />
          <KpiStatCard label="Tasks due this week" value={loading ? '…' : (k.tasksDueThisWeek ?? 0)} icon={ClipboardCheck} />
        </>
      }
      main={
        <DataTableCard
          title="Team workload"
          icon={Users}
          columns={[
            { key: 'name', label: 'Staff' },
            { key: 'role', label: 'Role' },
            { key: 'filingsOverdue', label: 'Filings overdue', align: 'right' },
            { key: 'filingsDueThisWeek', label: 'Due this week', align: 'right' },
            { key: 'filingsPending', label: 'Pending', align: 'right' },
            { key: 'tasksOverdue', label: 'Tasks overdue', align: 'right' },
            { key: 'tasksDueThisWeek', label: 'Tasks due', align: 'right' },
          ]}
          rows={workloadRows}
          emptyMessage={loading ? 'Loading…' : 'No open work.'}
        />
      }
      side={
        <div className="space-y-4">
          <DeadlineHeatmap days={heatmap?.days || []} today={heatmap?.today} title="Upcoming deadlines (8 weeks)" />
          <DataTableCard
            title="Top clients at risk"
            icon={AlertTriangle}
            columns={[
              { key: 'name', label: 'Client' },
              { key: 'bdm', label: 'BDM' },
              { key: 'overdueFilings', label: 'Filings', align: 'right' },
              { key: 'overdueTasks', label: 'Tasks', align: 'right' },
              { key: 'overdueInvoice', label: 'Invoice ₹', align: 'right' },
              { key: 'score', label: 'Score', align: 'right' },
            ]}
            rows={atRiskRows}
            empty={loading ? 'Loading…' : 'No clients at risk.'}
          />
        </div>
      }
    />
  )
}
