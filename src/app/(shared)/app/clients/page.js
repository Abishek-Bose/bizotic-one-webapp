'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Plus, Pencil, Trash2, Search, Users, Phone, Mail, MapPin, IndianRupee, FileText, ArrowDownUp, CheckSquare, UserCog, Sparkles, Bell } from 'lucide-react'
import BulkActionBar from '@/components/BulkActionBar'
import { SkeletonTable } from '@/components/Skeleton'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'
import ExportButton from '@/components/ExportButton'
import ExcelImportExport from '@/components/ExcelImportExport'
import TallyImportButton from '@/components/TallyImportButton'
import PageHeader from '@/components/PageHeader'
import AddClientForm from '@/components/billing/AddClientForm'
import ClientPortalManager from '@/components/clients/ClientPortalManager'
import DocumentRequestsPanel from '@/components/portal/DocumentRequestsPanel'
import ConfirmDialog from '@/components/ConfirmDialog'
import { useHasPermission, useUser } from '@/components/UserContext'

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
  const [confirmClient, setConfirmClient] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [editingClient, setEditingClient] = useState(null)
  const [bdms, setBdms] = useState([])
  const [bulkMode, setBulkMode] = useState(false)
  const [selected, setSelected] = useState(() => new Set())
  const [bulkBusy, setBulkBusy] = useState(false)
  const [bulkConfirmDelete, setBulkConfirmDelete] = useState(false)
  // Sprint 3 PR 2: surface a "Clear sample data" CTA only when the org
  // actually has seeded samples. Checked once on page mount and after a
  // successful clear so the button hides itself.
  const [hasSamples, setHasSamples] = useState(false)
  const [clearingSamples, setClearingSamples] = useState(false)
  const [confirmClearSamples, setConfirmClearSamples] = useState(false)

  const toast = useToast()
  const router = useRouter()
  const { user, loading: userLoading } = useUser()
  const can = useHasPermission()

  useEffect(() => {
    if (!userLoading && user && !can('clients.view')) {
      router.replace('/unauthorized')
    }
  }, [userLoading, user, can, router])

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
  useEffect(() => {
    fetch('/api/onboarding/sample-data')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d) setHasSamples(!!d.hasSamples) })
      .catch(() => {})
  }, [])

  async function handleClearSamples() {
    setClearingSamples(true)
    try {
      const res = await fetch('/api/onboarding/sample-data', { method: 'DELETE' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast(data.error || 'Could not clear sample data', 'error')
      } else {
        toast('Sample data cleared', 'success')
        setHasSamples(false)
        fetchClients()
      }
    } finally {
      setClearingSamples(false)
      setConfirmClearSamples(false)
    }
  }

  function toggleOne(id) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  }
  async function runBulk(action, value) {
    setBulkBusy(true)
    try {
      const res = await fetch('/api/clients/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: Array.from(selected), action, value }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { toast.error(data.error || 'Bulk action failed'); return }
      const n = data.updated ?? data.deleted ?? 0
      const skipped = data.skipped || 0
      toast.success(`${n} client${n === 1 ? '' : 's'} ${action === 'delete' ? 'deleted' : 'updated'}${skipped ? ` (${skipped} skipped — has tasks)` : ''}`)
      setSelected(new Set())
      setBulkConfirmDelete(false)
      fetchClients()
    } finally {
      setBulkBusy(false)
    }
  }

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

  function handleDelete(client) { setConfirmClient(client) }
  async function confirmDelete() {
    if (!confirmClient) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/clients/${confirmClient.id}`, { method: 'DELETE' })
      if (!res.ok) {
        const data = await res.json()
        toast.error(data.error || 'Failed to delete client')
        return
      }
      toast.success('Client deleted')
      if (selectedClient?.id === confirmClient.id) {
        setSelectedClient(null)
        setClientDetail(null)
      }
      setConfirmClient(null)
      fetchClients()
    } finally {
      setDeleting(false)
    }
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
          <div className="h-6 w-24 rounded animate-pulse" style={{ background: 'var(--gray-100)' }} />
          <div className="h-9 w-28 rounded-lg animate-pulse" style={{ background: 'var(--gray-100)' }} />
        </div>
        <SkeletonTable rows={8} cols={3} />
      </div>
    )
  }

  const transactions = getTransactions()

  return (
    <div className="space-y-4">
      {/* Header */}
      <PageHeader breadcrumb={['Home', 'CRM', 'Clients']} title="Parties" count={clients.length}>
        {can('clients.create') && can('clients.edit') && (
          <>
            <ExcelImportExport
              importUrl="/api/clients/import"
              label="Parties"
              onImported={fetchClients}
            />
            <TallyImportButton onImported={fetchClients} />
          </>
        )}
        <ExportButton
          columns={EXPORT_COLUMNS}
          rows={clients}
          filename="clients"
          title="Clients Report"
          excelUrl="/api/clients/export"
        />
        <button
          onClick={() => { setBulkMode((v) => !v); setSelected(new Set()) }}
          className={`flex items-center gap-2 rounded-lg border border-[var(--card-border)] px-3 py-1.5 text-sm ${bulkMode ? 'bg-[var(--primary-light)] text-[var(--primary)]' : 'text-[var(--gray-500)] hover:bg-[var(--background)]'}`}
        >
          <CheckSquare size={14} /> {bulkMode ? 'Exit bulk select' : 'Bulk select'}
        </button>
        {hasSamples && (
          <button
            type="button"
            onClick={() => setConfirmClearSamples(true)}
            className="flex items-center gap-2 rounded-lg border border-(--warning) bg-(--warning-light) px-3 py-1.5 text-sm text-(--warning) transition-colors hover:opacity-90"
            title="Remove the demo client, deal, task and lead created during onboarding"
          >
            <Sparkles size={14} /> Clear sample data
          </button>
        )}
        {can('clients.create') && (
          <button
            onClick={handleAddParty}
            className="flex items-center gap-2 btn btn-primary"
          >
            <Plus size={16} /> Add Party
          </button>
        )}
      </PageHeader>

      <ConfirmDialog
        open={confirmClearSamples}
        title="Clear sample data?"
        message="This removes the Acme Demo client, its sample deal and task, and the Priya Sharma lead. Anything you've created yourself is untouched."
        confirmLabel="Clear samples"
        busy={clearingSamples}
        onConfirm={handleClearSamples}
        onCancel={() => setConfirmClearSamples(false)}
      />

      {/* Master-Detail Layout */}
      <div className="flex flex-col lg:flex-row gap-4">
        {/* Left Panel — Party List */}
        <div className="w-full lg:w-80 flex-shrink-0 card flex flex-col" style={{ maxHeight: 'calc(100vh - 160px)' }}>
          {/* Search */}
          <div className="p-3 border-b border-[var(--card-border)]">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--gray-500)]" />
              <input
                placeholder="Search parties..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full form-input pl-9 pr-3 text-sm outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
              />
            </div>
          </div>

          {/* Party List */}
          <div className="flex-1 overflow-y-auto">
            {clients.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-[var(--gray-500)]">
                <Users size={32} className="mb-2" />
                <p className="text-sm">No parties found</p>
              </div>
            ) : (
              clients.map(c => {
                const rowContent = (
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[var(--foreground)] truncate">{c.clientName}</p>
                      <p className="text-xs text-[var(--gray-500)]">{c.clientShortCode} &middot; {c.bdm?.name || '—'}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className={`text-sm font-semibold ${
                        c.balance > 0 ? 'text-rose-600 dark:text-rose-400'
                        : c.balance < 0 ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-[var(--gray-500)]'
                      }`}>
                        ₹{Math.abs(c.balance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </p>
                      <p className="text-[10px] text-[var(--gray-500)]">
                        {c.balance > 0 ? 'owes' : c.balance < 0 ? 'advance' : 'settled'}
                      </p>
                    </div>
                  </div>
                )
                if (bulkMode) {
                  return (
                    <label key={c.id} className="flex w-full cursor-pointer items-center gap-2 border-b border-[var(--card-border)] px-4 py-3 hover:bg-[var(--table-row-hover)]">
                      <input
                        type="checkbox"
                        checked={selected.has(c.id)}
                        onChange={() => toggleOne(c.id)}
                        className="h-4 w-4 shrink-0 rounded border-[var(--card-border)]"
                      />
                      <div className="min-w-0 flex-1">{rowContent}</div>
                    </label>
                  )
                }
                return (
                  <button
                    key={c.id}
                    onClick={() => handleSelectClient(c)}
                    className={`w-full text-left px-4 py-3 table-row transition-colors ${
                      selectedClient?.id === c.id
                        ? 'bg-[var(--background)]'
                        : 'hover:bg-[var(--table-row-hover)]'
                    }`}
                  >
                    {rowContent}
                  </button>
                )
              })
            )}
          </div>

          {/* Pagination */}
          <div className="border-t border-[var(--card-border)] p-2">
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          </div>
        </div>

        {/* Right Panel — Party Detail */}
        <div className="flex-1 card overflow-hidden" style={{ maxHeight: 'calc(100vh - 160px)' }}>
          {!selectedClient ? (
            <div className="flex flex-col items-center justify-center h-full py-20 text-[var(--gray-500)]">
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
              <div className="p-4 sm:p-5 border-b border-[var(--card-border)]">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-[var(--foreground)]">{clientDetail.clientName}</h2>
                    <p className="text-sm text-[var(--gray-500)] mt-0.5">
                      <span className="rounded bg-[var(--background)] px-2 py-0.5 text-xs font-mono font-medium text-[var(--foreground)]">{clientDetail.clientShortCode}</span>
                      <span className="mx-2">&middot;</span>
                      BDM: {clientDetail.bdm?.name || '—'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    {can('clients.edit') && (
                    <button
                      onClick={handleEditParty}
                      className="rounded p-1.5 text-[var(--gray-500)] hover:bg-[var(--primary-light)] hover:text-[var(--foreground)] dark:hover:text-[var(--foreground)]"
                      title="Edit"
                    >
                      <Pencil size={15} />
                    </button>
                    )}
                    {can('clients.delete') && (
                    <button
                      onClick={() => handleDelete(clientDetail)}
                      className="rounded p-1.5 text-[var(--gray-500)] hover:bg-red-50 dark:hover:bg-red-950 hover:text-red-600 dark:hover:text-red-400"
                      title="Delete"
                    >
                      <Trash2 size={15} />
                    </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Party Info Grid */}
              <div className="p-5 border-b border-[var(--card-border)] grid grid-cols-1 sm:grid-cols-2 gap-4">
                {clientDetail.phone && (
                  <div className="flex items-center gap-2 text-sm">
                    <Phone size={14} className="text-[var(--gray-500)] flex-shrink-0" />
                    <span className="text-[var(--foreground)]">{clientDetail.phone}</span>
                  </div>
                )}
                {clientDetail.email && (
                  <div className="flex items-center gap-2 text-sm">
                    <Mail size={14} className="text-[var(--gray-500)] flex-shrink-0" />
                    <span className="text-[var(--foreground)]">{clientDetail.email}</span>
                  </div>
                )}
                {clientDetail.gstin && (
                  <div className="flex items-center gap-2 text-sm">
                    <FileText size={14} className="text-[var(--gray-500)] flex-shrink-0" />
                    <div>
                      <span className="text-[var(--foreground)]">{clientDetail.gstin}</span>
                      {clientDetail.gstRegistrationType && (
                        <span className="ml-2 rounded bg-[var(--background)] px-1.5 py-0.5 text-xs text-[var(--gray-500)]">{clientDetail.gstRegistrationType}</span>
                      )}
                    </div>
                  </div>
                )}
                {clientDetail.state && (
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin size={14} className="text-[var(--gray-500)] flex-shrink-0" />
                    <span className="text-[var(--foreground)]">{clientDetail.state}</span>
                  </div>
                )}
                {clientDetail.billingAddress && (
                  <div className="flex items-start gap-2 text-sm sm:col-span-2">
                    <MapPin size={14} className="text-[var(--gray-500)] flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs text-[var(--gray-500)] mb-0.5">Billing Address</p>
                      <p className="text-[var(--foreground)]">{clientDetail.billingAddress}</p>
                    </div>
                  </div>
                )}
                {clientDetail.shippingAddress && (
                  <div className="flex items-start gap-2 text-sm sm:col-span-2">
                    <MapPin size={14} className="text-[var(--gray-500)] flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs text-[var(--gray-500)] mb-0.5">Shipping Address</p>
                      <p className="text-[var(--foreground)]">{clientDetail.shippingAddress}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Summary Cards */}
              <div className="p-5 border-b border-[var(--card-border)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <div className="rounded-lg bg-[var(--background)] p-3">
                  <p className="text-xs text-[var(--gray-500)]">Revenue</p>
                  <p className="text-sm font-bold text-[var(--foreground)] mt-1">₹{(clientDetail.totalRevenue || 0).toLocaleString()}</p>
                </div>
                <div className="rounded-lg bg-[var(--background)] p-3">
                  <p className="text-xs text-[var(--gray-500)]">Projects</p>
                  <p className="text-sm font-bold text-[var(--foreground)] mt-1">{clientDetail._count?.tasks || 0}</p>
                </div>
                <div className="rounded-lg bg-[var(--background)] p-3">
                  <p className="text-xs text-[var(--gray-500)]">Invoices</p>
                  <p className="text-sm font-bold text-[var(--foreground)] mt-1">{(clientDetail._count?.invoices || 0) + (clientDetail._count?.newInvoices || 0)}</p>
                </div>
                <div className="rounded-lg bg-[var(--background)] p-3">
                  <p className="text-xs text-[var(--gray-500)]">Credit Limit</p>
                  <p className="text-sm font-bold text-[var(--foreground)] mt-1">₹{(clientDetail.creditLimit || 0).toLocaleString()}</p>
                </div>
                {/* Sprint 4 PR 2: GST notice count card. When the client has any
                    notices the whole card becomes a click-through to the notice
                    tracker pre-filtered by this client. */}
                {(() => {
                  const noticeCount = clientDetail._count?.gstNotices || 0
                  const cardInner = (
                    <>
                      <p className="text-xs text-(--gray-500) flex items-center gap-1">
                        <Bell size={12} /> GST Notices
                      </p>
                      <p className="text-sm font-bold text-foreground mt-1">{noticeCount}</p>
                    </>
                  )
                  if (noticeCount > 0) {
                    return (
                      <Link
                        href={`/app/gst-notice?clientId=${clientDetail.id}`}
                        className="rounded-lg bg-background p-3 transition-colors hover:bg-primary-light"
                      >
                        {cardInner}
                      </Link>
                    )
                  }
                  return <div className="rounded-lg bg-background p-3">{cardInner}</div>
                })()}
              </div>

              {/* Client portal access + documents (staff) */}
              {can('clients.edit') && (
                <div className="border-b border-[var(--card-border)] p-5 space-y-6">
                  <ClientPortalManager clientId={clientDetail.id} defaultEmail={clientDetail.email || ''} />
                  <DocumentRequestsPanel clientId={clientDetail.id} />
                </div>
              )}

              {/* Transactions Table */}
              <div className="flex-1">
                <div className="px-5 py-3 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[var(--foreground)] flex items-center gap-2">
                    <ArrowDownUp size={14} />
                    Transactions
                  </h3>
                  <span className="text-xs text-[var(--gray-500)]">{transactions.length} records</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="table-header">
                        <th className="px-5 py-2 text-left font-semibold text-[var(--gray-500)]">Type</th>
                        <th className="px-5 py-2 text-left font-semibold text-[var(--gray-500)]">Number</th>
                        <th className="px-5 py-2 text-left font-semibold text-[var(--gray-500)]">Date</th>
                        <th className="px-5 py-2 text-right font-semibold text-[var(--gray-500)]">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-5 py-8 text-center text-[var(--gray-500)] text-sm">
                            No transactions yet
                          </td>
                        </tr>
                      ) : (
                        transactions.map(txn => (
                          <tr key={txn.id} className="table-row">
                            <td className="px-5 py-2.5">
                              <span className="rounded bg-[var(--background)] px-2 py-0.5 text-xs font-medium text-[var(--foreground)] capitalize">
                                {txn.type.toLowerCase()}
                              </span>
                            </td>
                            <td className="px-5 py-2.5 text-[var(--foreground)] font-mono text-xs">{txn.number}</td>
                            <td className="px-5 py-2.5 text-[var(--gray-500)]">
                              {txn.date ? new Date(txn.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) : '—'}
                            </td>
                            <td className="px-5 py-2.5 text-right font-medium text-[var(--foreground)]">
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
          onClose={() => setShowForm(false)}
          onSaved={handleFormSaved}
        />
      )}

      {bulkMode && (
        <BulkActionBar
          count={selected.size}
          onClear={() => setSelected(new Set())}
          actions={[
            { label: 'Delete', icon: Trash2, danger: true, onClick: () => setBulkConfirmDelete(true) },
          ]}
        >
          <span className="flex items-center gap-1.5">
            <UserCog size={14} className="text-[var(--gray-500)]" />
            <select
              defaultValue=""
              onChange={(e) => { if (e.target.value) { runBulk('reassign', e.target.value); e.target.value = '' } }}
              disabled={bulkBusy}
              className="rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-2 py-1.5 text-sm text-[var(--foreground)]"
            >
              <option value="">Reassign BDM…</option>
              {bdms.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </span>
        </BulkActionBar>
      )}

      <ConfirmDialog
        open={bulkConfirmDelete}
        title="Delete clients"
        message={`Delete ${selected.size} selected client${selected.size === 1 ? '' : 's'}? Clients with existing tasks will be skipped. This cannot be undone.`}
        confirmLabel="Delete"
        busy={bulkBusy}
        onConfirm={() => runBulk('delete')}
        onCancel={() => setBulkConfirmDelete(false)}
      />

      <ConfirmDialog
        open={!!confirmClient}
        title="Delete client"
        message={confirmClient ? `Delete client "${confirmClient.clientName}"? This cannot be undone.` : ''}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setConfirmClient(null)}
      />
    </div>
  )
}
