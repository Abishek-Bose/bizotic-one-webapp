'use client'

import { useState, useEffect, useCallback, useId } from 'react'
import { Plus, Pencil, Search, X } from 'lucide-react'
import { useToast } from '@/components/Toast'
import PageHeader from '@/components/PageHeader'

const FIRM_TYPE_LABELS = { INDIVIDUAL: 'Individual', PARTNERSHIP: 'Partnership', COMPANY: 'Company' }
const DOC_FIELDS = [
  { key: 'aadhaar', label: 'Aadhaar' },
  { key: 'pan', label: 'PAN' },
  { key: 'photo', label: 'Photo' },
  { key: 'shopGeoTag', label: 'Shop Geo Tag' },
  { key: 'rentAgreement', label: 'Rent Agreement' },
  { key: 'landReceipts', label: 'Land Receipts' },
  { key: 'electricityBill', label: 'Electricity Bill' },
  { key: 'noc', label: 'NOC' },
  { key: 'other', label: 'Other' },
]

export default function AccountingGstDetailsPage() {
  const [details, setDetails] = useState([])
  const fieldId = useId()
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingDetail, setEditingDetail] = useState(null)
  const [clients, setClients] = useState([])
  const [saving, setSaving] = useState(false)
  const toast = useToast()

  const fetchDetails = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/accounting-gst-details')
      const data = await res.json()
      setDetails(data.gstDetails || [])
    } catch { /* ignore */ } finally {
      setLoading(false)
    }
  }, [])

  const fetchClients = useCallback(async () => {
    const res = await fetch('/api/accounting-clients?limit=200')
    const data = await res.json()
    setClients(data.clients || [])
  }, [])

  useEffect(() => { fetchDetails(); fetchClients() }, [fetchDetails, fetchClients])

  const filtered = search
    ? details.filter(d => {
        const q = search.toLowerCase()
        return (
          d.firmName?.toLowerCase().includes(q) ||
          d.accountingClient?.clientName?.toLowerCase().includes(q) ||
          d.accountingClient?.clientShortCode?.toLowerCase().includes(q) ||
          d.email?.toLowerCase().includes(q) ||
          d.mobile?.toLowerCase().includes(q)
        )
      })
    : details

  function handleEdit(detail) {
    setEditingDetail(detail)
    setShowModal(true)
  }

  function handleAdd() {
    setEditingDetail(null)
    setShowModal(true)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    const fd = new FormData(e.target)
    const body = { accountingClientId: fd.get('accountingClientId') }
    body.firmName = fd.get('firmName')
    body.firmType = fd.get('firmType')
    body.email = fd.get('email')
    body.mobile = fd.get('mobile')
    body.authorisedPerson = fd.get('authorisedPerson')
    body.businessAddress = fd.get('businessAddress')
    body.otherDescription = fd.get('otherDescription') || null
    DOC_FIELDS.forEach(f => { body[f.key] = fd.get(f.key) === 'on' })

    const res = await fetch('/api/accounting-gst-details', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    if (!res.ok) {
      const data = await res.json()
      toast.error(data.error || 'Failed to save')
      setSaving(false)
      return
    }

    toast.success('GST detail saved')
    setShowModal(false)
    fetchDetails()
    setSaving(false)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={['Home', 'Accounting Tasks', { label: 'Accounting Client', href: '/admin/accounting-clients' }, 'Client GST Details']}
        title="Accounting Client GST Details"
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-md">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--gray-500)]" />
          <input type="text" placeholder="Search by client, firm, email, mobile..." value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] py-2 pl-9 pr-3 text-sm text-[var(--foreground)] placeholder:text-[var(--gray-500)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" />
        </div>
        <button onClick={handleAdd} className="flex items-center gap-2 btn btn-primary">
          <Plus size={16} /> Add GST Detail
        </button>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="table-header">
                <th className="px-4 py-3 text-left tracking-wider">Client</th>
                <th className="px-4 py-3 text-left tracking-wider">Firm Name</th>
                <th className="px-4 py-3 text-left tracking-wider">Type</th>
                <th className="px-4 py-3 text-left tracking-wider">Email</th>
                <th className="px-4 py-3 text-left tracking-wider">Mobile</th>
                <th className="px-4 py-3 text-left tracking-wider">Authorised Person</th>
                <th className="px-4 py-3 text-right tracking-wider">Actions</th>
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
                      <span className="font-medium text-[var(--foreground)]">{d.accountingClient?.clientName || '—'}</span>
                      {d.accountingClient?.clientShortCode && (
                        <span className="ml-1.5 rounded bg-[var(--background)] px-1.5 py-0.5 text-xs font-mono text-[var(--gray-500)]">
                          {d.accountingClient.clientShortCode}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[var(--foreground)]">{d.firmName}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{FIRM_TYPE_LABELS[d.firmType] || d.firmType}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{d.email}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{d.mobile}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{d.authorisedPerson}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => handleEdit(d)}
                        className="rounded p-1.5 text-[var(--gray-500)] hover:bg-[var(--primary-light)] hover:text-[var(--foreground)]" title="Edit">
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

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="card w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b border-[var(--card-border)]">
              <h2 className="text-lg font-bold text-[var(--foreground)]">
                {editingDetail ? 'Edit GST Detail' : 'Add GST Detail'}
              </h2>
              <button onClick={() => setShowModal(false)} className="text-[var(--gray-500)] hover:text-[var(--foreground)]">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-4 space-y-4">
              <div>
                <label htmlFor={`${fieldId}-accountingClientId`} className="block text-sm font-medium text-[var(--foreground)] mb-1">Accounting Client *</label>
                <select id={`${fieldId}-accountingClientId`} name="accountingClientId" defaultValue={editingDetail?.accountingClientId || ''} required
                  className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] py-2 px-3 text-sm outline-none focus:border-[var(--primary)]">
                  <option value="">Select Client</option>
                  {clients.map(c => <option key={c.id} value={c.id}>{c.clientName} ({c.clientShortCode})</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor={`${fieldId}-firmName`} className="block text-sm font-medium text-[var(--foreground)] mb-1">Firm Name *</label>
                  <input id={`${fieldId}-firmName`} name="firmName" defaultValue={editingDetail?.firmName || ''} required
                    className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] py-2 px-3 text-sm outline-none focus:border-[var(--primary)]" />
                </div>
                <div>
                  <label htmlFor={`${fieldId}-firmType`} className="block text-sm font-medium text-[var(--foreground)] mb-1">Firm Type *</label>
                  <select id={`${fieldId}-firmType`} name="firmType" defaultValue={editingDetail?.firmType || ''} required
                    className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] py-2 px-3 text-sm outline-none focus:border-[var(--primary)]">
                    <option value="">Select</option>
                    <option value="INDIVIDUAL">Individual</option>
                    <option value="PARTNERSHIP">Partnership</option>
                    <option value="COMPANY">Company</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor={`${fieldId}-email`} className="block text-sm font-medium text-[var(--foreground)] mb-1">Email *</label>
                  <input id={`${fieldId}-email`} name="email" type="email" defaultValue={editingDetail?.email || ''} required
                    className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] py-2 px-3 text-sm outline-none focus:border-[var(--primary)]" />
                </div>
                <div>
                  <label htmlFor={`${fieldId}-mobile`} className="block text-sm font-medium text-[var(--foreground)] mb-1">Mobile *</label>
                  <input id={`${fieldId}-mobile`} name="mobile" defaultValue={editingDetail?.mobile || ''} required
                    className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] py-2 px-3 text-sm outline-none focus:border-[var(--primary)]" />
                </div>
              </div>
              <div>
                <label htmlFor={`${fieldId}-authorisedPerson`} className="block text-sm font-medium text-[var(--foreground)] mb-1">Authorised Person *</label>
                <input id={`${fieldId}-authorisedPerson`} name="authorisedPerson" defaultValue={editingDetail?.authorisedPerson || ''} required
                  className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] py-2 px-3 text-sm outline-none focus:border-[var(--primary)]" />
              </div>
              <div>
                <label htmlFor={`${fieldId}-businessAddress`} className="block text-sm font-medium text-[var(--foreground)] mb-1">Business Address *</label>
                <textarea id={`${fieldId}-businessAddress`} name="businessAddress" rows={2} defaultValue={editingDetail?.businessAddress || ''} required
                  className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] py-2 px-3 text-sm outline-none focus:border-[var(--primary)]" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--foreground)] mb-2">Documents</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {DOC_FIELDS.map(f => (
                    <label key={f.key} className="flex items-center gap-2 text-sm text-[var(--foreground)]">
                      <input type="checkbox" name={f.key} defaultChecked={editingDetail?.[f.key] || false} />
                      {f.label}
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <label htmlFor={`${fieldId}-otherDescription`} className="block text-sm font-medium text-[var(--foreground)] mb-1">Other Description</label>
                <input id={`${fieldId}-otherDescription`} name="otherDescription" defaultValue={editingDetail?.otherDescription || ''}
                  className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] py-2 px-3 text-sm outline-none focus:border-[var(--primary)]" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">Cancel</button>
                <button type="submit" disabled={saving} className="btn btn-primary">
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
