'use client'

import { useState, useEffect } from 'react'
import { Plus, Pencil, Trash2, Search, Users, Phone, Mail, MapPin, IndianRupee, FileText, ArrowDownUp } from 'lucide-react'
import { SkeletonTable } from '@/components/Skeleton'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'
import ExportButton from '@/components/ExportButton'
import AddClientForm from '@/components/billing/AddClientForm'

const EXPORT_COLUMNS = [
  { label: 'Client Name', accessor: c => c.clientName },
  { label: 'Short Code', accessor: c => c.clientShortCode },
  { label: 'GSTIN', accessor: c => c.gstin || '' },
  { label: 'Phone', accessor: c => c.phone || '' },
  { label: 'BDM', accessor: c => c.bdm?.name || '' },
  { label: 'Projects', accessor: c => c._count?.tasks || 0 },
  { label: 'Revenue', accessor: c => c.totalRevenue || 0 },
]

export default function AdminClientsPage() {
  const [clients, setClients] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  // Detail panel
  const [selectedClient, setSelectedClient] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [clientDetail, setClientDetail] = useState(null)

  // Form modal
  const [showForm, setShowForm] = useState(false)
  const [editingClient, setEditingClient] = useState(null)
  const [bdms, setBdms] = useState([])

  const toast = useToast()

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

  async function fetchBdms() {
    const res = await fetch('/api/users?role=bdm&limit=100')
    const data = await res.json()
    setBdms(data.users || [])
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
  useEffect(() => { fetchBdms() }, [])

  function handleAddParty() {
    setEditingClient(null)
    setShowForm(true)
  }

  function handleEditParty() {
    setEditingClient(clientDetail)
    setShowForm(true)
  }

  function handleFormSaved(savedClient, stayOpen) {
    if (!stayOpen) setShowForm(false)
    fetchClients()
    // Refresh detail if editing the currently selected client
    if (selectedClient && savedClient.id === selectedClient.id) {
      fetchClientDetail(savedClient.id)
    }
  }

  async function handleDelete(client) {
    if (!confirm(`Delete client "${client.clientName}"?`)) return
    const res = await fetch(`/api/clients/${client.id}`, { method: 'DELETE' })
    if (!res.ok) {
      const data = await res.json()
      toast.error(data.error || 'Failed to delete client')
      return
    }
    toast.success('Client deleted')
    if (selectedClient?.id === client.id) {
      setSelectedClient(null)
      setClientDetail(null)
    }
    fetchClients()
  }

  // Build transaction list from detail data
  function getTransactions() {
    if (!clientDetail) return []
    const txns = []

    // From newInvoices (Invoice model)
    if (clientDetail.newInvoices) {
      clientDetail.newInvoices.forEach(inv => {
        txns.push({
          id: inv.id,
          type: inv.documentType?.replace(/_/g, ' ') || 'Invoice',
          number: inv.invoiceNumber || '—',
          date: inv.invoiceDate,
          amount: inv.grandTotal || 0,
          status: inv.status,
        })
      })
    }

    // From payments
    if (clientDetail.payments) {
      clientDetail.payments.forEach(p => {
        txns.push({
          id: p.id,
          type: p.direction === 'PAYMENT_OUT' ? 'Payment Out' : 'Payment In',
          number: p.receiptNo || '—',
          date: p.paidAt,
          amount: p.amount || 0,
          status: p.direction,
        })
      })
    }

    // From old billing invoices
    if (clientDetail.invoices) {
      clientDetail.invoices.forEach(inv => {
        txns.push({
          id: inv.id,
          type: 'Billing',
          number: inv.id.slice(-6).toUpperCase(),
          date: inv.createdAt,
          amount: inv.amount || 0,
          status: inv.paymentStatus,
        })
      })
    }

    // Sort by date desc
    txns.sort((a, b) => new Date(b.date) - new Date(a.date))
    return txns
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="h-6 w-24 rounded bg-zinc-200 dark:bg-zinc-700 animate-pulse" />
          <div className="h-9 w-28 rounded-lg bg-zinc-200 dark:bg-zinc-700 animate-pulse" />
        </div>
        <SkeletonTable rows={8} cols={3} />
      </div>
    )
  }

  const transactions = getTransactions()

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">Parties</h1>
        <div className="flex items-center gap-3">
          <ExportButton columns={EXPORT_COLUMNS} rows={clients} filename="clients" title="Clients Report" />
          <button
            onClick={handleAddParty}
            className="flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            <Plus size={16} /> Add Party
          </button>
        </div>
      </div>

      {/* Master-Detail Layout */}
      <div className="flex flex-col lg:flex-row gap-4">
        {/* Left Panel — Party List */}
        <div className="w-full lg:w-80 flex-shrink-0 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex flex-col" style={{ maxHeight: 'calc(100vh - 160px)' }}>
          {/* Search */}
          <div className="p-3 border-b border-zinc-200 dark:border-zinc-800">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
              <input
                placeholder="Search parties..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 py-1.5 pl-9 pr-3 text-sm outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
              />
            </div>
          </div>

          {/* Party List */}
          <div className="flex-1 overflow-y-auto">
            {clients.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-zinc-400 dark:text-zinc-500">
                <Users size={32} className="mb-2" />
                <p className="text-sm">No parties found</p>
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
                      <p className="text-xs text-zinc-500 dark:text-zinc-500">{c.clientShortCode} &middot; {c.bdm?.name || '—'}</p>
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
        <div className="flex-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden" style={{ maxHeight: 'calc(100vh - 160px)' }}>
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
              <div className="p-4 sm:p-5 border-b border-zinc-200 dark:border-zinc-800">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">{clientDetail.clientName}</h2>
                    <p className="text-sm text-zinc-500 dark:text-zinc-500 mt-0.5">
                      <span className="rounded bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-xs font-mono font-medium text-zinc-700 dark:text-zinc-300">{clientDetail.clientShortCode}</span>
                      <span className="mx-2">&middot;</span>
                      BDM: {clientDetail.bdm?.name || '—'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={handleEditParty}
                      className="rounded p-1.5 text-zinc-400 dark:text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-700 dark:hover:text-zinc-300"
                      title="Edit"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      onClick={() => handleDelete(clientDetail)}
                      className="rounded p-1.5 text-zinc-400 dark:text-zinc-500 hover:bg-red-50 dark:hover:bg-red-950 hover:text-red-600 dark:hover:text-red-400"
                      title="Delete"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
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
              <div className="p-5 border-b border-zinc-200 dark:border-zinc-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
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
                  <p className="text-xs text-zinc-500 dark:text-zinc-500">Credit Limit</p>
                  <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100 mt-1">₹{(clientDetail.creditLimit || 0).toLocaleString()}</p>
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

      {/* Add/Edit Client Modal */}
      {showForm && (
        <AddClientForm
          client={editingClient}
          bdms={bdms}
          onClose={() => setShowForm(false)}
          onSaved={handleFormSaved}
        />
      )}
    </div>
  )
}
