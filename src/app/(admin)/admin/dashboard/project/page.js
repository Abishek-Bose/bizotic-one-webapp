'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell } from 'recharts'
import DashboardGridLayout from '@/components/dashboard/widgets/DashboardGridLayout'
import StageCardWithFilters from '@/components/dashboard/widgets/StageCardWithFilters'
import DataTableCard from '@/components/dashboard/widgets/DataTableCard'
import DateRangePicker from '@/components/dashboard/widgets/DateRangePicker'
import ExportDropdown from '@/components/dashboard/widgets/ExportDropdown'
import { exportDashboardPdf, exportDashboardExcel } from '@/lib/exportDashboard'

const STATUS_LABELS = {
  ASSIGNED: 'Prospecting',
  PROCESSING: 'Qualification',
  REVISION: 'Proposal',
  ON_HOLD: 'Negotiation',
  COMPLETED: 'Closing',
}

const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981']

function StageBars({ data, height = 200 }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--card-border)" vertical={false} />
        <XAxis dataKey="stage" stroke="var(--gray-500)" fontSize={10} tickLine={false} axisLine={false} />
        <YAxis stroke="var(--gray-500)" fontSize={10} tickLine={false} axisLine={false} />
        <Tooltip
          contentStyle={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 8, fontSize: 12 }}
        />
        <Bar dataKey="count" radius={[4, 4, 0, 0]}>
          {data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

export default function ProjectDashboardPage() {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [dateRange, setDateRange] = useState({ from: '', to: '' })

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const params = new URLSearchParams({ limit: '500' })
        if (dateRange.from) params.set('from', dateRange.from)
        if (dateRange.to) params.set('to', dateRange.to)
        const res = await fetch(`/api/tasks?${params}`)
        const data = await res.json()
        setTasks(data.tasks || [])
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [dateRange])

  function buildExportConfig() {
    return {
      title: 'Project Dashboard',
      subtitle: dateRange.from && dateRange.to ? `${dateRange.from} – ${dateRange.to}` : 'All time',
      kpis: all.map(s => ({ label: s.stage, value: s.count })),
      tables: [
        {
          title: 'Recent Projects',
          columns: [
            { label: 'Name', key: 'name' },
            { label: 'Client', key: 'client' },
            { label: 'Category', key: 'category' },
            { label: 'Stage', key: 'stage' },
            { label: 'Due Date', key: 'due' },
          ],
          rows: tasks.slice(0, 20).map(t => ({
            name: (t.description || '').slice(0, 60),
            client: t.client?.clientName || '',
            category: t.category || '',
            stage: STATUS_LABELS[t.status] || t.status,
            due: t.deadline ? new Date(t.deadline).toLocaleDateString('en-GB') : '',
          })),
        },
      ],
    }
  }

  // Bucket tasks by status (mapped to project stage labels)
  const all = ['ASSIGNED', 'PROCESSING', 'REVISION', 'ON_HOLD', 'COMPLETED'].map(s => ({
    stage: STATUS_LABELS[s],
    count: tasks.filter(t => t.status === s).length,
  }))
  const open = all.filter(s => s.stage !== 'Closing')
  const closed = all.filter(s => s.stage === 'Closing')
  const stalled = all.filter(s => s.stage === 'Negotiation')

  return (
    <DashboardGridLayout
      header={
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs text-[var(--gray-500)]">Home &gt; Dashboard &gt; Project Dashboard</p>
            <h1 className="mt-1 text-xl font-bold text-[var(--foreground)]">Project Dashboard</h1>
          </div>
          <div className="flex items-center gap-2">
            <DateRangePicker value={dateRange} onChange={setDateRange} />
            <ExportDropdown
              onExportPdf={() => exportDashboardPdf(buildExportConfig())}
              onExportExcel={() => exportDashboardExcel(buildExportConfig())}
            />
          </div>
        </div>
      }
      stages={
        <>
          <StageCardWithFilters title="Projects By Stage">
            <StageBars data={all} />
          </StageCardWithFilters>
          <StageCardWithFilters title="Open Projects By Stage">
            <StageBars data={open} />
          </StageCardWithFilters>
          <StageCardWithFilters title="Stalled Projects (On Hold)">
            <StageBars data={stalled} />
          </StageCardWithFilters>
          <StageCardWithFilters title="Closed Projects">
            <StageBars data={closed} />
          </StageCardWithFilters>
        </>
      }
      table={
        <DataTableCard
          title="Recent Projects"
          loading={loading}
          cta={
            <Link href="/admin/tasks" className="flex items-center gap-1 btn btn-primary text-xs px-3 py-1.5">
              <Plus size={13} /> Add Project
            </Link>
          }
          columns={[
            { key: 'description', label: 'Name', render: r => r.description?.slice(0, 60) || '—' },
            { key: 'client', label: 'Client', render: r => r.client?.clientName || '—' },
            { key: 'category', label: 'Category', render: r => r.category || '—' },
            {
              key: 'status',
              label: 'Stage',
              render: r => STATUS_LABELS[r.status] || r.status,
            },
            {
              key: 'deadline',
              label: 'Due Date',
              render: r => r.deadline ? new Date(r.deadline).toLocaleDateString('en-GB') : '—',
            },
          ]}
          rows={tasks.slice(0, 10)}
          emptyMessage="No projects found"
        />
      }
    />
  )
}
