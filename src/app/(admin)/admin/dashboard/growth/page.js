'use client'

import { useState, useEffect } from 'react'
import { TrendingUp, Users, Percent, Activity } from 'lucide-react'
import DashboardGridLayout from '@/components/dashboard/widgets/DashboardGridLayout'
import KpiStatCard from '@/components/dashboard/widgets/KpiStatCard'
import RevenueTrendChart from '@/components/dashboard/widgets/RevenueTrendChart'
import DonutBreakdown from '@/components/dashboard/widgets/DonutBreakdown'
import PipelineStagesChart from '@/components/dashboard/widgets/PipelineStagesChart'
import DataTableCard from '@/components/dashboard/widgets/DataTableCard'
import ExportDropdown from '@/components/dashboard/widgets/ExportDropdown'
import DateRangePicker from '@/components/dashboard/widgets/DateRangePicker'
import { exportDashboardPdf, exportDashboardExcel } from '@/lib/exportDashboard'

function formatINR(n) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n || 0)
}

export default function GrowthDashboardPage() {
  const [growth, setGrowth] = useState([])
  const [retention, setRetention] = useState(null)
  const [region, setRegion] = useState([])
  const [loading, setLoading] = useState(true)
  const [year] = useState(new Date().getFullYear())
  const [dateRange, setDateRange] = useState({ from: '', to: '' })

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const params = new URLSearchParams()
        if (dateRange.from) params.set('from', dateRange.from)
        if (dateRange.to) params.set('to', dateRange.to)
        const qs = params.toString()
        const sepAmp = qs ? `&${qs}` : ''
        const sep = qs ? `?${qs}` : ''
        const [g, r, rg] = await Promise.all([
          fetch(`/api/analytics/monthly-growth?year=${year}${sepAmp}`).then(r => r.json()),
          fetch(`/api/analytics/retention?days=90${sepAmp}`).then(r => r.json()),
          fetch(`/api/analytics/region-growth${sep}`).then(r => r.json()),
        ])
        setGrowth(g.data || [])
        setRetention(r.data || null)
        setRegion(rg.data || [])
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [year, dateRange])

  function buildExportConfig() {
    return {
      title: 'Growth Dashboard',
      subtitle: dateRange.from && dateRange.to ? `${dateRange.from} – ${dateRange.to}` : `Year: ${year}`,
      kpis: [
        { label: 'Total Revenue Growth', value: formatINR(totalRevenue) },
        { label: 'Avg Conversion Rate', value: `${avgConversion.toFixed(1)}%` },
        { label: 'New Customers', value: totalNewCustomers },
        { label: 'Avg Monthly Growth %', value: `${avgGrowth.toFixed(1)}%` },
        { label: 'Retention %', value: retention ? `${retention.retentionPct}%` : '—' },
        { label: 'Churn %', value: retention ? `${retention.churnPct}%` : '—' },
      ],
      tables: [
        {
          title: 'Revenue Growth Overview',
          columns: [
            { label: 'Period', key: 'month' },
            { label: 'Customers', key: 'customers' },
            { label: 'Conversion', key: 'conv' },
            { label: 'Revenue', key: 'revenue' },
            { label: 'Growth %', key: 'growth' },
          ],
          rows: growth.map(g => ({
            month: g.month,
            customers: g.newCustomers,
            conv: `${g.conversionPct}%`,
            revenue: formatINR(g.revenue),
            growth: `${g.growthPct >= 0 ? '+' : ''}${g.growthPct}%`,
          })),
        },
        {
          title: 'Region-wise Growth',
          columns: [
            { label: 'State', key: 'state' },
            { label: 'Clients', key: 'clients' },
            { label: 'Revenue', key: 'revenue' },
          ],
          rows: region.map(r => ({
            state: r.state,
            clients: r.clientCount,
            revenue: formatINR(r.revenue),
          })),
        },
      ],
    }
  }

  // Aggregate KPIs from growth data
  const totalRevenue = growth.reduce((s, m) => s + (m.revenue || 0), 0)
  const totalNewCustomers = growth.reduce((s, m) => s + (m.newCustomers || 0), 0)
  const avgConversion = growth.length > 0
    ? growth.reduce((s, m) => s + (m.conversionPct || 0), 0) / growth.length
    : 0
  const avgGrowth = growth.length > 0
    ? growth.reduce((s, m) => s + (m.growthPct || 0), 0) / growth.length
    : 0

  // Latest month delta
  const latest = growth[growth.length - 1] || {}

  // Trend chart
  const trendData = growth.map(g => ({ name: g.month, Growth: g.revenue }))

  // Region stages mapping
  const regionStages = region.map(r => ({ label: r.state, count: r.clientCount, value: formatINR(r.revenue) }))

  return (
    <DashboardGridLayout
      header={
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs text-[var(--gray-500)]">Home &gt; Dashboard &gt; Growth Dashboard</p>
            <h1 className="mt-1 text-xl font-bold text-[var(--foreground)]">Growth Dashboard</h1>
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
      kpis={
        <>
          <KpiStatCard label="Total Revenue Growth" value={formatINR(totalRevenue)} icon={TrendingUp} delta={Number(avgGrowth.toFixed(1))} deltaSuffix="vs Last Month" />
          <KpiStatCard label="Conversion Rate" value={`${avgConversion.toFixed(1)}%`} icon={Percent} delta={latest.conversionPct || 0} deltaSuffix="latest month" />
          <KpiStatCard label="New Customers" value={totalNewCustomers} icon={Users} delta={latest.newCustomers || 0} deltaSuffix="this month" />
          <KpiStatCard label="Monthly Growth %" value={`${avgGrowth.toFixed(1)}%`} icon={Activity} delta={latest.growthPct || 0} deltaSuffix="latest" />
        </>
      }
      main={
        <RevenueTrendChart
          title="Growth Trend"
          data={trendData}
          tabs={[]}
          series={[
            { key: 'Growth', label: 'Revenue', color: '#6366f1', type: 'area' },
          ]}
          yFormatter={v => `₹${(v / 1000).toFixed(0)}K`}
        />
      }
      side={
        retention ? (
          <DonutBreakdown
            title="Retention"
            centerLabel="Retained"
            centerValue={`${retention.retentionPct}%`}
            data={[
              { label: 'Retained', value: retention.retained },
              { label: 'Churned', value: retention.churned },
            ]}
            colors={['#10b981', '#ef4444']}
          />
        ) : (
          <div className="card card-body text-sm text-[var(--gray-500)]">Loading retention…</div>
        )
      }
      stages={
        <PipelineStagesChart title="Region-wise Growth" stages={regionStages} variant="bars" />
      }
      table={
        <DataTableCard
          title="Revenue Growth Overview"
          loading={loading}
          columns={[
            { key: 'month', label: 'Period' },
            { key: 'newCustomers', label: 'Customers', align: 'right' },
            { key: 'conversionPct', label: 'Conversion', align: 'right', render: r => `${r.conversionPct}%` },
            { key: 'revenue', label: 'Revenue', align: 'right', render: r => formatINR(r.revenue) },
            {
              key: 'growthPct',
              label: 'Growth',
              align: 'right',
              render: r => (
                <span className={r.growthPct >= 0 ? 'text-green-600' : 'text-red-600'}>
                  {r.growthPct >= 0 ? '+' : ''}{r.growthPct}%
                </span>
              ),
            },
            {
              key: 'status',
              label: 'Status',
              render: r => (
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${r.growthPct >= 0 ? 'bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-400' : 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-400'}`}>
                  {r.growthPct >= 0 ? 'On Track' : 'Below Target'}
                </span>
              ),
            },
          ]}
          rows={growth}
          emptyMessage="No growth data available"
        />
      }
    />
  )
}
