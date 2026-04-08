'use client'

import { useState, useEffect } from 'react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell } from 'recharts'
import DashboardGridLayout from '@/components/dashboard/widgets/DashboardGridLayout'
import StageCardWithFilters from '@/components/dashboard/widgets/StageCardWithFilters'
import DataTableCard from '@/components/dashboard/widgets/DataTableCard'
import DateRangePicker from '@/components/dashboard/widgets/DateRangePicker'
import ExportDropdown from '@/components/dashboard/widgets/ExportDropdown'
import { exportDashboardPdf, exportDashboardExcel } from '@/lib/exportDashboard'

const STATUS_BADGE = {
  NEW: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  CONTACTED: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
  QUALIFIED: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900 dark:text-cyan-300',
  PROPOSAL: 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300',
  NEGOTIATION: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300',
  CONVERTED: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
  LOST: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
}

const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#06b6d4', '#10b981', '#ef4444']

function StageBars({ data, height = 200 }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--card-border)" vertical={false} />
        <XAxis dataKey="status" stroke="var(--gray-500)" fontSize={10} tickLine={false} axisLine={false} />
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

export default function LeadsDashboardPage() {
  const [leadsByStage, setLeadsByStage] = useState([])
  const [recentLeads, setRecentLeads] = useState([])
  const [loading, setLoading] = useState(true)
  const [dateRange, setDateRange] = useState({ from: '', to: '' })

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
        const [stagesRes, leadsRes] = await Promise.all([
          fetch(`/api/analytics/leads-by-stage${sep}`).then(r => r.json()),
          fetch(`/api/leads?limit=10${sepAmp}`).then(r => r.json()),
        ])
        setLeadsByStage(stagesRes.data || [])
        setRecentLeads(leadsRes.leads || [])
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [dateRange])

  function buildExportConfig() {
    return {
      title: 'Leads Dashboard',
      subtitle: dateRange.from && dateRange.to ? `${dateRange.from} – ${dateRange.to}` : 'All time',
      kpis: leadsByStage.map(s => ({ label: s.status, value: s.count })),
      tables: [
        {
          title: 'Recent Leads',
          columns: [
            { label: 'Lead Name', key: 'name' },
            { label: 'Company', key: 'company' },
            { label: 'Phone', key: 'phone' },
            { label: 'Status', key: 'status' },
            { label: 'Assigned To', key: 'assignedTo' },
          ],
          rows: recentLeads.map(l => ({
            name: l.name,
            company: l.company || '',
            phone: l.phone || '',
            status: l.status,
            assignedTo: l.assignedTo?.name || '',
          })),
        },
      ],
    }
  }

  const all = leadsByStage
  const lost = leadsByStage.filter(s => s.status === 'LOST')
  const won = leadsByStage.filter(s => s.status === 'CONVERTED')

  return (
    <DashboardGridLayout
      header={
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs text-[var(--gray-500)]">Home &gt; Dashboard &gt; Leads Dashboard</p>
            <h1 className="mt-1 text-xl font-bold text-[var(--foreground)]">Leads Dashboard</h1>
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
          <StageCardWithFilters title="Leads By Stage">
            <StageBars data={all} />
          </StageCardWithFilters>
          <StageCardWithFilters title="Lost Leads Stage">
            <StageBars data={lost} />
          </StageCardWithFilters>
          <StageCardWithFilters title="Converted Leads Stage">
            <StageBars data={won} />
          </StageCardWithFilters>
        </>
      }
      table={
        <DataTableCard
          title="Recently Created Leads"
          loading={loading}
          columns={[
            { key: 'name', label: 'Lead Name' },
            { key: 'company', label: 'Company', render: r => r.company || '—' },
            { key: 'phone', label: 'Phone', render: r => r.phone || '—' },
            {
              key: 'status',
              label: 'Status',
              render: r => (
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[r.status] || ''}`}>
                  {r.status}
                </span>
              ),
            },
            { key: 'assignedTo', label: 'Assigned To', render: r => r.assignedTo?.name || '—' },
          ]}
          rows={recentLeads}
          emptyMessage="No leads yet — create one in /admin/leads/new"
        />
      }
    />
  )
}
