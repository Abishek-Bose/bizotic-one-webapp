'use client'

import { useState, useEffect } from 'react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell } from 'recharts'
import DashboardGridLayout from '@/components/dashboard/widgets/DashboardGridLayout'
import StageCardWithFilters from '@/components/dashboard/widgets/StageCardWithFilters'
import DataTableCard from '@/components/dashboard/widgets/DataTableCard'
import DateRangePicker from '@/components/dashboard/widgets/DateRangePicker'
import ExportDropdown from '@/components/dashboard/widgets/ExportDropdown'
import { exportDashboardPdf, exportDashboardExcel } from '@/lib/exportDashboard'

const STAGE_BADGE = {
  PROSPECTING: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  QUALIFICATION: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
  PROPOSAL: 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300',
  NEGOTIATION: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300',
  CLOSING: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900 dark:text-cyan-300',
  WON: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
  LOST: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
}

const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#06b6d4', '#10b981', '#ef4444']

function formatINR(n) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n || 0)
}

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

export default function DealsDashboardPage() {
  const [dealsByStage, setDealsByStage] = useState([])
  const [recentDeals, setRecentDeals] = useState([])
  const [loading, setLoading] = useState(true)
  const [dateRange, setDateRange] = useState({ from: '', to: '' })
  const [pipelines, setPipelines] = useState({ a: 'sales', b: 'sales', c: 'sales', d: 'sales' })

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const params = new URLSearchParams()
        if (dateRange.from) params.set('from', dateRange.from)
        if (dateRange.to) params.set('to', dateRange.to)
        const qs = params.toString()
        const sep = qs ? `?${qs}` : ''
        const sepAmp = qs ? `&${qs}` : ''
        const [stagesRes, dealsRes] = await Promise.all([
          fetch(`/api/analytics/deals-by-stage${sep}`).then(r => r.json()),
          fetch(`/api/deals?limit=10${sepAmp}`).then(r => r.json()),
        ])
        setDealsByStage(stagesRes.data || [])
        setRecentDeals(dealsRes.deals || [])
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [dateRange])

  function buildExportConfig() {
    return {
      title: 'Deals Dashboard',
      subtitle: dateRange.from && dateRange.to ? `${dateRange.from} – ${dateRange.to}` : 'All time',
      kpis: dealsByStage.map(s => ({ label: s.stage, value: `${s.count} (${formatINR(s.value)})` })),
      tables: [
        {
          title: 'Recent Deals',
          columns: [
            { label: 'Deal Name', key: 'name' },
            { label: 'Stage', key: 'stage' },
            { label: 'Value', key: 'value' },
            { label: 'Owner', key: 'owner' },
            { label: 'Client', key: 'client' },
          ],
          rows: recentDeals.map(d => ({
            name: d.name,
            stage: d.stage,
            value: formatINR(d.value),
            owner: d.owner?.name || '',
            client: d.client?.clientName || '',
          })),
        },
      ],
    }
  }

  // Filtered datasets per card
  const all = dealsByStage
  const lost = dealsByStage.filter(s => s.stage === 'LOST')
  const won = dealsByStage.filter(s => s.stage === 'WON')
  const open = dealsByStage.filter(s => !['WON', 'LOST'].includes(s.stage))

  return (
    <DashboardGridLayout
      header={
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs text-[var(--gray-500)]">Home &gt; Dashboard &gt; Deals Dashboard</p>
            <h1 className="mt-1 text-xl font-bold text-[var(--foreground)]">Deals Dashboard</h1>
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
          <StageCardWithFilters
            title="Deals By Stage"
            onFilterChange={({ pipeline }) => setPipelines(p => ({ ...p, a: pipeline }))}
          >
            <StageBars data={all} />
          </StageCardWithFilters>
          <StageCardWithFilters
            title="Lost Deals Stage"
            onFilterChange={({ pipeline }) => setPipelines(p => ({ ...p, b: pipeline }))}
          >
            <StageBars data={lost} />
          </StageCardWithFilters>
          <StageCardWithFilters
            title="Won Deals Stage"
            onFilterChange={({ pipeline }) => setPipelines(p => ({ ...p, c: pipeline }))}
          >
            <StageBars data={won} />
          </StageCardWithFilters>
          <StageCardWithFilters
            title="Open Deals By Stage"
            onFilterChange={({ pipeline }) => setPipelines(p => ({ ...p, d: pipeline }))}
          >
            <StageBars data={open} />
          </StageCardWithFilters>
        </>
      }
      table={
        <DataTableCard
          title="Recently Created Deals"
          loading={loading}
          columns={[
            { key: 'name', label: 'Deal Name' },
            {
              key: 'stage',
              label: 'Stage',
              render: r => (
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STAGE_BADGE[r.stage] || ''}`}>
                  {r.stage}
                </span>
              ),
            },
            { key: 'value', label: 'Value', align: 'right', render: r => formatINR(r.value) },
            { key: 'owner', label: 'Owner', render: r => r.owner?.name || '—' },
            { key: 'client', label: 'Client', render: r => r.client?.clientName || '—' },
          ]}
          rows={recentDeals}
          emptyMessage="No deals yet — create one in /admin/deals/new"
        />
      }
    />
  )
}
