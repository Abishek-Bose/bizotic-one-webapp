'use client'

import { useEffect, useState } from 'react'
import { Plus, Search, Download } from 'lucide-react'
import { useRouter } from 'next/navigation'
import PageHeader from '@/components/PageHeader'
import Pagination from '@/components/Pagination'
import FilterPills from '@/components/FilterPills'
import RowActions from '@/components/RowActions'
import ResponsiveTable from '@/components/mobile/ResponsiveTable'
import { useToast } from '@/components/Toast'
import { useHasPermission, useUser } from '@/components/UserContext'
import NetPriceQuoteForm from './NetPriceQuoteForm'

const STATUS_BADGE = {
  DRAFT: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  CONVERTED: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
}

function formatCurrency(n) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(n) || 0)
}

function formatDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function NetPriceQuotesPage() {
  const router = useRouter()
  const toast = useToast()
  const { user } = useUser()
  const can = useHasPermission()
  const [quotes, setQuotes] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [editing, setEditing] = useState(null) // { id, ... } or 'new' or null
  const [converting, setConverting] = useState(null)

  const role = user?.role
  const roleBase = role === 'admin' || role === 'sub-admin' ? '/admin'
    : role === 'bdm' ? '/bdm'
    : role === 'team_leader' ? '/leader' : '/member'

  async function fetchQuotes() {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: '15' })
      if (status) params.set('status', status)
      if (search) params.set('search', search)
      const res = await fetch(`/api/net-price-quotes?${params}`)
      const data = await res.json()
      setQuotes(data.quotes || [])
      setTotalPages(data.totalPages || 1)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchQuotes() }, [page, status, search])
  useEffect(() => { setPage(1) }, [status, search])

  async function handleDelete(id) {
    if (!confirm('Delete this draft quote?')) return
    const res = await fetch(`/api/net-price-quotes/${id}`, { method: 'DELETE' })
    if (res.ok) {
      toast.success('Quote deleted')
      fetchQuotes()
    } else {
      const data = await res.json().catch(() => ({}))
      toast.error(data.error || 'Failed to delete')
    }
  }

  async function handleConvert(quote) {
    if (!confirm(`Generate a SALE_INVOICE for ${quote.quoteNumber}?`)) return
    setConverting(quote.id)
    try {
      const res = await fetch(`/api/net-price-quotes/${quote.id}/convert`, { method: 'POST' })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Failed to convert')
        return
      }
      toast.success(`Invoice ${data.invoice.invoiceNumber} generated`)
      fetchQuotes()
    } catch {
      toast.error('Network error')
    } finally {
      setConverting(null)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader breadcrumb={['Home', 'Finance', 'Net Price Quote']} title="Net Price Quote" count={quotes.length}>
        {can('netPriceQuotes.create') && (
          <button onClick={() => setEditing('new')} className="flex items-center gap-2 btn btn-primary">
            <Plus size={16} /> Create Quote
          </button>
        )}
      </PageHeader>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--gray-500)]" />
          <input
            placeholder="Search by quote # or client..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="form-input w-full pl-9"
          />
        </div>
        <FilterPills
          value={status}
          onChange={setStatus}
          options={[
            { value: '', label: 'All' },
            { value: 'DRAFT', label: 'Drafts' },
            { value: 'CONVERTED', label: 'Converted' },
          ]}
        />
      </div>

      <ResponsiveTable
        rows={quotes}
        rowKey={q => q.id}
        loading={loading}
        columns={[
          {
            key: 'convert', label: '',
            cell: q => {
              if (q.status === 'CONVERTED') return null
              const busy = converting === q.id
              return (
                <input
                  type="checkbox"
                  disabled={busy || !can('netPriceQuotes.edit')}
                  checked={false}
                  onChange={() => handleConvert(q)}
                  title="Convert to invoice"
                  className="h-4 w-4 cursor-pointer accent-[var(--primary)] disabled:opacity-40"
                />
              )
            },
          },
          {
            key: 'quoteNumber', primary: true, label: 'Quote #',
            cell: q => <span className="font-medium text-[var(--foreground)]">{q.quoteNumber}</span>,
          },
          {
            key: 'client', label: 'Client',
            cell: q => q.client?.clientName || '—',
          },
          {
            key: 'items', label: 'Items', align: 'right',
            cell: q => q._count?.items ?? '—',
          },
          {
            key: 'grandTotal', label: 'Grand Total', align: 'right',
            cell: q => <span className="font-medium">{formatCurrency(q.grandTotal)}</span>,
          },
          {
            key: 'status', label: 'Status',
            cell: q => (
              <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium ${STATUS_BADGE[q.status] || ''}`}>
                {q.status === 'CONVERTED' && q.convertedToInvoice
                  ? `Converted → ${q.convertedToInvoice.invoiceNumber}`
                  : q.status}
              </span>
            ),
          },
          { key: 'createdAt', label: 'Created', cell: q => formatDate(q.createdAt), className: 'text-[var(--gray-500)]' },
        ]}
        actions={q => {
          if (q.status === 'CONVERTED') {
            return (
              <button
                onClick={() => router.push(`${roleBase}/billing/${q.convertedToInvoiceId}`)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--card-border)] px-2.5 py-1 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--gray-100)]"
                title="Open invoice to download"
              >
                <Download size={13} /> Bill
              </button>
            )
          }
          return (
            <RowActions
              onEdit={can('netPriceQuotes.edit') ? () => setEditing(q) : undefined}
              onDelete={can('netPriceQuotes.delete') ? () => handleDelete(q.id) : undefined}
            />
          )
        }}
        emptyState={(
          <div className="card px-4 py-12 text-center text-sm text-[var(--gray-500)]">
            No quotes yet. Click <strong>Create Quote</strong> to start.
          </div>
        )}
      />

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />

      {editing && (
        <NetPriceQuoteForm
          quote={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); fetchQuotes() }}
        />
      )}
    </div>
  )
}
