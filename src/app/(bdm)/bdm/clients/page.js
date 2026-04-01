'use client'

import { useState, useEffect } from 'react'
import { Search, Users, Phone, Mail, MapPin, FileText, ArrowDownUp } from 'lucide-react'
import { SkeletonCard, SkeletonTable } from '@/components/Skeleton'
import Pagination from '@/components/Pagination'
import ExportButton from '@/components/ExportButton'

const EXPORT_COLUMNS = [
  { label: 'Client Name', accessor: c => c.clientName },
  { label: 'Short Code', accessor: c => c.clientShortCode },
  { label: 'GSTIN', accessor: c => c.gstin || '' },
  { label: 'Phone', accessor: c => c.phone || '' },
  { label: 'Projects', accessor: c => c._count?.tasks || 0 },
  { label: 'Revenue', accessor: c => c.totalRevenue || 0 },
]

export default function BdmClientsPage() {
  const [clients, setClients] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  // Detail panel
  const [selectedClient, setSelectedClient] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [clientDetail, setClientDetail] = useState(null)

  async function fetchClients() {
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    params.set('page', String(page))
    params.set('limit', '20')
    const res = await fetch(`/api/clients?${params}`)
    const data = await res.json()
    setClients(data.clients || [])
    setTotalPages(data.totalPages || 1)
    setLoading(false)
  }

  async function fetchClientDetail(id) {
    setDetailLoading(true)
    const res = await fetch(`/api/clients/${id}`)
    const data = await res.json()
    setClientDetail(data.client || null)
    setDetailLoading(false)
  }

  function handleSelectClient(client) {
    setSelectedClient(client)
    fetchClientDetail(client.id)
  }

  useEffect(() => { fetchClients() }, [search, page])
  useEffect(() => { setPage(1) }, [search])

  // Build transaction list from detail data
  function getTransactions() {
    if (!clientDetail) return []
    const txns = []

    if (clientDetail.newInvoices) {
      clientDetail.newInvoices.forEach(inv => {
        txns.push({
          id: inv.id,
          type: inv.documentType?.replace(/_/g, ' ') || 'Invoice',
          number: inv.invoiceNumber || '—',
          date: inv.invoiceDate,
          amount: inv.grandTotal || 0,
        })
      })
    }

    if (clientDetail.payments) {
      clientDetail.payments.forEach(p => {
        txns.push({
          id: p.id,
          type: p.direction === 'PAYMENT_OUT' ? 'Payment Out' : 'Payment In',
          number: p.receiptNo || '—',
          date: p.paidAt,
          amount: p.amount || 0,
        })
      })
    }

    if (clientDetail.invoices) {
      clientDetail.invoices.forEach(inv => {
        txns.push({
          id: inv.id,
          type: 'Billing',
          number: inv.id.slice(-6).toUpperCase(),
          date: inv.createdAt,
          amount: inv.amount || 0,
        })
      })
    }

    txns.sort((a, b) => new Date(b.date) - new Date(a.date))
    return txns
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-6 w-32 rounded bg-zinc-200 dark:bg-zinc-700 animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
        <SkeletonTable rows={4} cols={3} />
      </div>
    )
  }

  const transactions = getTransactions()

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">My Parties</h1>
        <ExportButton columns={EXPORT_COLUMNS} rows={clients} filename="my-clients" title="My Clients Report" />
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Total Clients</p>
          <p className="text-lg font-bold text-zinc-900 dark:text-zinc-100">{clients.length}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Total Projects</p>
          <p className="text-lg font-bold text-zinc-900 dark:text-zinc-100">{clients.reduce((sum, c) => sum + (c._count?.tasks || 0), 0)}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Total Revenue</p>
          <p className="text-lg font-bold text-zinc-900 dark:text-zinc-100">₹{clients.reduce((sum, c) => sum + (c.totalRevenue || 0), 0).toLocaleString()}</p>
        </div>
      </div>

      {/* Master-Detail Layout */}
      <div className="flex flex-col lg:flex-row gap-4">
        {/* Left Panel — Party List */}
        <div className="w-full lg:w-80 flex-shrink-0 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex flex-col" style={{ maxHeight: 'calc(100vh - 260px)' }}>
          {/* Search */}
          <div className="p-3 border-b border-zinc-200 dark:border-zinc-800">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
              <input
                placeholder="Search parties..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 py-1.5 pl-9 pr-3 text-sm outline-none focus:border-zinc-900 dark:focus:border-zinc-400 placeholder-zinc-400 dark:placeholder-zinc-500"
              />
            </div>
          </div>

          {/* Party List */}
          <div className="flex-1 overflow-y-auto">
            {clients.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-zinc-400 dark:text-zinc-500">
                <Users size={32} className="mb-2" />
                <p className="text-sm">No parties assigned to you</p>
              </div>
            ) : (
              clients.map(c => (
                <button
                  key={c.id}
                  onClick={() => handleSelectClient(c)}
                  className={`w-full text-left px-4 py-3 border-b border-zinc-100 dark:border-zinc-800 last:border-0 transition-colors ${
                    selectedClient?.id === c.id
                      ? 'bg-zinc-100 dark:bg-zinc-800'
                      : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{c.clientName}</p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-500">{c.clientShortCode}</p>
                    </div>
                    <p className={`text-sm font-medium ${c.totalRevenue > 0 ? 'text-green-600 dark:text-green-400' : 'text-zinc-400 dark:text-zinc-500'}`}>
                      ₹{(c.totalRevenue || 0).toLocaleString()}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Pagination */}
          <div className="border-t border-zinc-200 dark:border-zinc-800 p-2">
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          </div>
        </div>

        {/* Right Panel — Party Detail */}
        <div className="flex-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden" style={{ maxHeight: 'calc(100vh - 260px)' }}>
          {!selectedClient ? (
            <div className="flex flex-col items-center justify-center h-full py-20 text-zinc-400 dark:text-zinc-500">
              <Users size={48} className="mb-3" />
              <p className="text-sm">Select a party to view details</p>
            </div>
          ) : detailLoading ? (
            <div className="p-6">
              <SkeletonTable rows={4} cols={2} />
            </div>
          ) : clientDetail ? (
            <div className="flex flex-col h-full overflow-y-auto">
              {/* Party Header */}
              <div className="p-5 border-b border-zinc-200 dark:border-zinc-800">
                <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">{clientDetail.clientName}</h2>
                <p className="text-sm text-zinc-500 dark:text-zinc-500 mt-0.5">
                  <span className="rounded bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-xs font-mono font-medium text-zinc-700 dark:text-zinc-300">{clientDetail.clientShortCode}</span>
                </p>
              </div>

              {/* Party Info Grid */}
              <div className="p-5 border-b border-zinc-200 dark:border-zinc-800 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {clientDetail.phone && (
                  <div className="flex items-center gap-2 text-sm">
                    <Phone size={14} className="text-zinc-400 dark:text-zinc-500 flex-shrink-0" />
                    <span className="text-zinc-700 dark:text-zinc-300">{clientDetail.phone}</span>
                  </div>
                )}
                {clientDetail.email && (
                  <div className="flex items-center gap-2 text-sm">
                    <Mail size={14} className="text-zinc-400 dark:text-zinc-500 flex-shrink-0" />
                    <span className="text-zinc-700 dark:text-zinc-300">{clientDetail.email}</span>
                  </div>
                )}
                {clientDetail.gstin && (
                  <div className="flex items-center gap-2 text-sm">
                    <FileText size={14} className="text-zinc-400 dark:text-zinc-500 flex-shrink-0" />
                    <div>
                      <span className="text-zinc-700 dark:text-zinc-300">{clientDetail.gstin}</span>
                      {clientDetail.gstRegistrationType && (
                        <span className="ml-2 rounded bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 text-xs text-zinc-500 dark:text-zinc-400">{clientDetail.gstRegistrationType}</span>
                      )}
                    </div>
                  </div>
                )}
                {clientDetail.state && (
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin size={14} className="text-zinc-400 dark:text-zinc-500 flex-shrink-0" />
                    <span className="text-zinc-700 dark:text-zinc-300">{clientDetail.state}</span>
                  </div>
                )}
                {clientDetail.billingAddress && (
                  <div className="flex items-start gap-2 text-sm sm:col-span-2">
                    <MapPin size={14} className="text-zinc-400 dark:text-zinc-500 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-500 mb-0.5">Billing Address</p>
                      <p className="text-zinc-700 dark:text-zinc-300">{clientDetail.billingAddress}</p>
                    </div>
                  </div>
                )}
                {clientDetail.shippingAddress && (
                  <div className="flex items-start gap-2 text-sm sm:col-span-2">
                    <MapPin size={14} className="text-zinc-400 dark:text-zinc-500 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-500 mb-0.5">Shipping Address</p>
                      <p className="text-zinc-700 dark:text-zinc-300">{clientDetail.shippingAddress}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Summary Cards */}
              <div className="p-5 border-b border-zinc-200 dark:border-zinc-800 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-lg bg-zinc-50 dark:bg-zinc-800/50 p-3">
                  <p className="text-xs text-zinc-500 dark:text-zinc-500">Revenue</p>
                  <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100 mt-1">₹{(clientDetail.totalRevenue || 0).toLocaleString()}</p>
                </div>
                <div className="rounded-lg bg-zinc-50 dark:bg-zinc-800/50 p-3">
                  <p className="text-xs text-zinc-500 dark:text-zinc-500">Projects</p>
                  <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100 mt-1">{clientDetail._count?.tasks || 0}</p>
                </div>
                <div className="rounded-lg bg-zinc-50 dark:bg-zinc-800/50 p-3">
                  <p className="text-xs text-zinc-500 dark:text-zinc-500">Invoices</p>
                  <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100 mt-1">{(clientDetail._count?.invoices || 0) + (clientDetail._count?.newInvoices || 0)}</p>
                </div>
                <div className="rounded-lg bg-zinc-50 dark:bg-zinc-800/50 p-3">
                  <p className="text-xs text-zinc-500 dark:text-zinc-500">Opening Balance</p>
                  <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100 mt-1">₹{(clientDetail.openingBalance || 0).toLocaleString()}</p>
                </div>
              </div>

              {/* Transactions Table */}
              <div className="flex-1">
                <div className="px-5 py-3 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                    <ArrowDownUp size={14} />
                    Transactions
                  </h3>
                  <span className="text-xs text-zinc-500 dark:text-zinc-500">{transactions.length} records</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-y border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50">
                        <th className="px-5 py-2 text-left font-medium text-zinc-500 dark:text-zinc-400">Type</th>
                        <th className="px-5 py-2 text-left font-medium text-zinc-500 dark:text-zinc-400">Number</th>
                        <th className="px-5 py-2 text-left font-medium text-zinc-500 dark:text-zinc-400">Date</th>
                        <th className="px-5 py-2 text-right font-medium text-zinc-500 dark:text-zinc-400">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-5 py-8 text-center text-zinc-400 dark:text-zinc-500 text-sm">
                            No transactions yet
                          </td>
                        </tr>
                      ) : (
                        transactions.map(txn => (
                          <tr key={txn.id} className="border-b border-zinc-100 dark:border-zinc-800 last:border-0">
                            <td className="px-5 py-2.5">
                              <span className="rounded bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 capitalize">
                                {txn.type.toLowerCase()}
                              </span>
                            </td>
                            <td className="px-5 py-2.5 text-zinc-700 dark:text-zinc-300 font-mono text-xs">{txn.number}</td>
                            <td className="px-5 py-2.5 text-zinc-600 dark:text-zinc-400">
                              {txn.date ? new Date(txn.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                            </td>
                            <td className="px-5 py-2.5 text-right font-medium text-zinc-900 dark:text-zinc-100">
                              ₹{txn.amount.toLocaleString()}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
