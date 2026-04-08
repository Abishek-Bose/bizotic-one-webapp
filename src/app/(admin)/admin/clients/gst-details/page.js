'use client'

import { useState, useEffect, useCallback } from 'react'
import { Plus, Pencil, Search } from 'lucide-react'
import GstDetailModal from '@/components/GstDetailModal'
import { useToast } from '@/components/Toast'

const FIRM_TYPE_LABELS = {
  INDIVIDUAL: 'Individual',
  PARTNERSHIP: 'Partnership',
  COMPANY: 'Company',
}

export default function GstDetailsPage() {
  const [details, setDetails] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const toast = useToast()

  const fetchDetails = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/gst-details')
      const data = await res.json()
      setDetails(data.gstDetails || [])
    } catch {
      // ignore
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchDetails()
  }, [fetchDetails])

  const filtered = search
    ? details.filter(d => {
        const q = search.toLowerCase()
        return (
          d.firmName?.toLowerCase().includes(q) ||
          d.client?.clientName?.toLowerCase().includes(q) ||
          d.client?.clientShortCode?.toLowerCase().includes(q) ||
          d.email?.toLowerCase().includes(q) ||
          d.mobile?.toLowerCase().includes(q)
        )
      })
    : details

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs" style={{ color: 'var(--gray-500)' }}>
          Home &gt; Clients &gt; Client GST Details
        </p>
        <h1 className="text-xl font-bold mt-1" style={{ color: 'var(--foreground)' }}>
          Client GST Details
        </h1>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-md">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--gray-500)]" />
          <input
            type="text"
            placeholder="Search by client, firm, email, mobile..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] py-2 pl-9 pr-3 text-sm text-[var(--foreground)] placeholder:text-[var(--gray-500)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
          />
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 btn btn-primary"
        >
          <Plus size={16} /> Add GST Detail
        </button>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="table-header">
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">Client</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">Firm Name</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">Type</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">Email</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">Mobile</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">Authorised Person</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 6 }).map((_, r) => (
                  <tr key={r} className="animate-pulse" style={{ borderBottom: '1px solid var(--table-border)' }}>
                    {Array.from({ length: 7 }).map((_, c) => (
                      <td key={c} className="px-4 py-3.5">
                        <div className="h-3 w-24 rounded" style={{ background: 'var(--gray-100)', opacity: 0.6 }} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-sm text-[var(--gray-500)]">
                    No GST details found. Click <strong>Add GST Detail</strong> to create one.
                  </td>
                </tr>
              ) : (
                filtered.map(d => (
                  <tr key={d.id} className="table-row">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="font-medium text-[var(--foreground)]">{d.client?.clientName || '—'}</span>
                      {d.client?.clientShortCode && (
                        <span className="ml-1.5 rounded bg-[var(--background)] px-1.5 py-0.5 text-xs font-mono text-[var(--gray-500)]">
                          {d.client.clientShortCode}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[var(--foreground)]">{d.firmName}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{FIRM_TYPE_LABELS[d.firmType] || d.firmType}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{d.email}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{d.mobile}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{d.authorisedPerson}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setShowModal(true)}
                        className="rounded p-1.5 text-[var(--gray-500)] hover:bg-[var(--primary-light)] hover:text-[var(--foreground)]"
                        title="Edit (open modal and select this client)"
                      >
                        <Pencil size={15} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <GstDetailModal
        open={showModal}
        onClose={() => setShowModal(false)}
        onSaved={() => {
          toast.success('GST detail saved')
          fetchDetails()
        }}
      />
    </div>
  )
}
