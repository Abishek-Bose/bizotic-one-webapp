'use client'

import { useState, useEffect } from 'react'
import { Plus, Pencil, Trash2, Search } from 'lucide-react'
import { SkeletonTable } from '@/components/Skeleton'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'
import ExportButton from '@/components/ExportButton'

const EXPORT_COLUMNS = [
  { label: 'Client Name', accessor: c => c.clientName },
  { label: 'Short Code', accessor: c => c.clientShortCode },
  { label: 'BDM', accessor: c => c.bdm?.name || '' },
  { label: 'Projects', accessor: c => c._count?.tasks || 0 },
  { label: 'Revenue', accessor: c => c.totalRevenue || 0 },
]

export default function AdminClientsPage() {
  const [clients, setClients] = useState([])
  const [bdms, setBdms] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingClient, setEditingClient] = useState(null)
  const [form, setForm] = useState({ clientName: '', clientShortCode: '', bdmId: '' })
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const toast = useToast()

  async function fetchData() {
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    params.set('page', String(page))
    params.set('limit', '10')
    const [clientsRes, usersRes] = await Promise.all([
      fetch(`/api/clients?${params}`),
      fetch('/api/users?role=bdm&limit=100'),
    ])
    const clientsData = await clientsRes.json()
    const usersData = await usersRes.json()
    setClients(clientsData.clients || [])
    setTotalPages(clientsData.totalPages || 1)
    setBdms(usersData.users || [])
    setLoading(false)
  }

  useEffect(() => { fetchData() }, [search, page])
  useEffect(() => { setPage(1) }, [search])

  function resetForm() {
    setForm({ clientName: '', clientShortCode: '', bdmId: '' })
    setEditingClient(null)
    setShowForm(false)
    setError('')
  }

  function handleEdit(client) {
    setForm({ clientName: client.clientName, clientShortCode: client.clientShortCode, bdmId: client.bdm?.id || '' })
    setEditingClient(client)
    setShowForm(true)
    setError('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    const url = editingClient ? `/api/clients/${editingClient.id}` : '/api/clients'
    const method = editingClient ? 'PUT' : 'POST'

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })

    const data = await res.json()
    if (!res.ok) {
      setError(data.error)
      return
    }

    toast.success(editingClient ? 'Client updated successfully' : 'Client created successfully')
    resetForm()
    fetchData()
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
    fetchData()
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="h-6 w-24 rounded bg-zinc-200 dark:bg-zinc-700 animate-pulse" />
          <div className="h-9 w-28 rounded-lg bg-zinc-200 dark:bg-zinc-700 animate-pulse" />
        </div>
        <SkeletonTable rows={5} cols={6} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">Clients</h1>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
            <input
              placeholder="Search name or code..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 py-1.5 pl-9 pr-3 text-sm outline-none focus:border-zinc-900 dark:focus:border-zinc-400 w-56"
            />
          </div>
        <ExportButton columns={EXPORT_COLUMNS} rows={clients} filename="clients" title="Clients Report" />
        <button
          onClick={() => { resetForm(); setShowForm(true) }}
          className="flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          <Plus size={16} /> Add Client
        </button>
        </div>
      </div>

      {/* Form */}
      {showForm && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
          <h2 className="mb-4 text-sm font-bold text-zinc-900 dark:text-zinc-100">{editingClient ? 'Edit Client' : 'Create Client'}</h2>
          {error && <p className="mb-3 rounded-lg bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 px-4 py-2 text-sm text-red-600 dark:text-red-400">{error}</p>}
          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <input
              placeholder="Client Name"
              required
              value={form.clientName}
              onChange={e => setForm({ ...form, clientName: e.target.value })}
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
            />
            <input
              placeholder="Short Code (e.g. ABCM)"
              required
              value={form.clientShortCode}
              onChange={e => setForm({ ...form, clientShortCode: e.target.value.toUpperCase() })}
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
            />
            <select
              required
              value={form.bdmId}
              onChange={e => setForm({ ...form, bdmId: e.target.value })}
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
            >
              <option value="">Select BDM</option>
              {bdms.map(b => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
            <div className="flex gap-2">
              <button type="submit" className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200">
                {editingClient ? 'Update' : 'Create'}
              </button>
              <button type="button" onClick={resetForm} className="rounded-lg bg-zinc-100 dark:bg-zinc-800 px-4 py-2 text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50">
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Client Name</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Short Code</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">BDM</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Projects</th>
              <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Revenue</th>
              <th className="px-4 py-3 text-right font-medium text-zinc-500 dark:text-zinc-400">Actions</th>
            </tr>
          </thead>
          <tbody>
            {clients.map(c => (
              <tr key={c.id} className="border-b border-zinc-100 dark:border-zinc-800 last:border-0">
                <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100">{c.clientName}</td>
                <td className="px-4 py-3">
                  <span className="rounded bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-xs font-mono font-medium text-zinc-700 dark:text-zinc-300">{c.clientShortCode}</span>
                </td>
                <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{c.bdm?.name || '—'}</td>
                <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{c._count?.tasks || 0}</td>
                <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100">₹{c.totalRevenue?.toLocaleString() || 0}</td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-1">
                    <button onClick={() => handleEdit(c)} className="rounded p-1.5 text-zinc-400 dark:text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-700 dark:hover:text-zinc-300">
                      <Pencil size={15} />
                    </button>
                    <button onClick={() => handleDelete(c)} className="rounded p-1.5 text-zinc-400 dark:text-zinc-500 hover:bg-red-50 dark:hover:bg-red-950 hover:text-red-600 dark:hover:text-red-400">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {clients.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-zinc-400 dark:text-zinc-500">No clients found</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  )
}
