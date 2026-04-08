'use client'

import { useState, useEffect } from 'react'
import { TrendingUp, IndianRupee, Target, Trophy, XCircle, BarChart3 } from 'lucide-react'
import DashboardGridLayout from '@/components/dashboard/widgets/DashboardGridLayout'
import KpiStatCard from '@/components/dashboard/widgets/KpiStatCard'
import RevenueTrendChart from '@/components/dashboard/widgets/RevenueTrendChart'
import DonutBreakdown from '@/components/dashboard/widgets/DonutBreakdown'
import DataTableCard from '@/components/dashboard/widgets/DataTableCard'
import DateRangePicker from '@/components/dashboard/widgets/DateRangePicker'
import ExportDropdown from '@/components/dashboard/widgets/ExportDropdown'
import { exportDashboardPdf, exportDashboardExcel } from '@/lib/exportDashboard'

const STATUS_BADGE = {
  PAID: 'bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-400',
  SENT: 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-400',
  DRAFT: 'bg-gray-50 text-gray-700 dark:bg-gray-900 dark:text-gray-400',
  OVERDUE: 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-400',
  PARTIALLY_PAID: 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-400',
  CANCELLED: 'bg-slate-50 text-slate-700 dark:bg-slate-900 dark:text-slate-400',
}

function formatINR(n) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n || 0)
}

export default function SalesOverviewPage() {
  const [monthly, setMonthly] = useState(null)
  const [recentInvoices, setRecentInvoices] = useState([])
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
        const [monthlyRes, invoicesRes] = await Promise.all([
          fetch(`/api/revenue/monthly${qs ? `?${qs}` : ''}`).then(r => r.json()),
          fetch(`/api/invoices?limit=10${qs ? `&${qs}` : ''}`).then(r => r.json()),
        ])
        setMonthly(monthlyRes)
        setRecentInvoices(invoicesRes.invoices || [])
      } catch {
        // ignore
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [dateRange])

  function buildExportConfig() {
    return {
      title: 'Sales Overview',
      subtitle: dateRange.from && dateRange.to ? `${dateRange.from} – ${dateRange.to}` : 'All time',
      kpis: [
        { label: 'MTD Revenue', value: formatINR(mtdRevenue) },
        { label: 'YTD Revenue', value: formatINR(ytdRevenue) },
        { label: 'Conversion Rate', value: `${conversionPct.toFixed(1)}%` },
        { label: 'Avg Invoice Size', value: formatINR(avgInvoiceSize) },
        { label: 'Invoices Won', value: wonCount },
        { label: 'Invoices Lost', value: lostCount },
        { label: 'Total Invoiced', value: formatINR(totalInvoiced) },
        { label: 'Outstanding', value: formatINR(totalUnpaid) },
      ],
      tables: [
        {
          title: 'Recent Invoices',
          columns: [
            { label: 'Client', key: 'client' },
            { label: 'Invoice #', key: 'invoiceNumber' },
            { label: 'Amount', key: 'amount' },
            { label: 'Status', key: 'status' },
            { label: 'Date', key: 'date' },
          ],
          rows: recentInvoices.map(r => ({
            client: r.client?.clientName || '',
            invoiceNumber: r.invoiceNumber,
            amount: formatINR(r.grandTotal),
            status: r.status,
            date: new Date(r.invoiceDate).toLocaleDateString('en-GB'),
          })),
        },
      ],
    }
  }

  const months = monthly?.months || []
  const totalInvoiced = months.reduce((s, m) => s + (m.totalInvoiced || 0), 0)
  const totalPaid = months.reduce((s, m) => s + (m.totalPaid || 0), 0)
  const totalUnpaid = totalInvoiced - totalPaid

  // Build chart data with friendly month labels
  const chartData = months.map(m => {
    const [, mm] = m.month.split('-')
    return {
      name: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][parseInt(mm, 10) - 1],
      Revenue: m.totalPaid,
      Invoiced: m.totalInvoiced,
    }
  })

  // KPI calculations
  const now = new Date()
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const mtdRevenue = months.find(m => m.month === currentMonthKey)?.totalPaid || 0
  const ytdRevenue = totalPaid

  const wonCount = recentInvoices.filter(i => i.status === 'PAID').length
  const lostCount = recentInvoices.filter(i => i.status === 'CANCELLED').length
  const totalCount = recentInvoices.length
  const conversionPct = totalCount > 0 ? (wonCount / totalCount) * 100 : 0
  const avgInvoiceSize = totalCount > 0
    ? recentInvoices.reduce((s, i) => s + (i.grandTotal || 0), 0) / totalCount
    : 0

  return (
    <DashboardGridLayout
      header={
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs text-[var(--gray-500)]">Home &gt; Dashboard &gt; Sales Overview</p>
            <h1 className="mt-1 text-xl font-bold text-[var(--foreground)]">Sales Overview</h1>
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
          <KpiStatCard label="MTD Revenue" value={formatINR(mtdRevenue)} icon={IndianRupee} delta={2.5} deltaSuffix="vs Last Month" />
          <KpiStatCard label="YTD Revenue" value={formatINR(ytdRevenue)} icon={TrendingUp} delta={12.4} deltaSuffix="vs Last Year" />
          <KpiStatCard label="Conversion Rate" value={`${conversionPct.toFixed(1)}%`} icon={Target} delta={5.6} deltaSuffix="vs Last Month" />
          <KpiStatCard label="Avg Invoice Size" value={formatINR(avgInvoiceSize)} icon={BarChart3} delta={-1.2} deltaSuffix="vs Last Month" />
        </>
      }
      footerRow={
        <>
          <KpiStatCard label="Invoices Won (Paid)" value={wonCount} icon={Trophy} iconBg="rgb(220 252 231)" iconColor="rgb(22 163 74)" delta={8.0} />
          <KpiStatCard label="Invoices Lost (Cancelled)" value={lostCount} icon={XCircle} iconBg="rgb(254 226 226)" iconColor="rgb(220 38 38)" delta={-3.4} />
          <KpiStatCard label="Total Invoiced" value={formatINR(totalInvoiced)} icon={IndianRupee} delta={4.2} />
          <KpiStatCard label="Outstanding" value={formatINR(totalUnpaid)} icon={IndianRupee} delta={-2.1} />
        </>
      }
      main={
        <RevenueTrendChart
          title="Sales Growth"
          data={chartData}
          series={[
            { key: 'Revenue', label: 'Paid Revenue', color: '#6366f1', type: 'area' },
            { key: 'Invoiced', label: 'Invoiced', color: '#8b5cf6', type: 'line' },
          ]}
          yFormatter={v => `₹${(v / 1000).toFixed(0)}K`}
        />
      }
      side={
        <DonutBreakdown
          title="Paid vs Unpaid"
          centerLabel="Total"
          centerValue={formatINR(totalInvoiced)}
          data={[
            { label: 'Paid', value: totalPaid },
            { label: 'Unpaid', value: totalUnpaid },
          ]}
          colors={['#10b981', '#f59e0b']}
        />
      }
      table={
        <DataTableCard
          title="Recently Created Invoices"
          loading={loading}
          columns={[
            { key: 'client', label: 'Client', render: r => r.client?.clientName || '—' },
            { key: 'invoiceNumber', label: 'Invoice #', render: r => r.invoiceNumber },
            { key: 'amount', label: 'Amount', align: 'right', render: r => formatINR(r.grandTotal) },
            {
              key: 'status',
              label: 'Status',
              render: r => (
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[r.status] || ''}`}>
                  {r.status}
                </span>
              ),
            },
            { key: 'date', label: 'Date', render: r => new Date(r.invoiceDate).toLocaleDateString('en-GB') },
          ]}
          rows={recentInvoices}
        />
      }
    />
  )
}
