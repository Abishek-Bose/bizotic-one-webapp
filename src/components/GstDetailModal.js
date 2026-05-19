'use client'

import { useState, useEffect, useId } from 'react'
import { X, RefreshCw } from 'lucide-react'
import Alert from '@/components/Alert'

// Masters India returns `ctb` (constitution of business) strings like
// "Proprietorship" / "Partnership" / "Private Limited Company". Map them
// to our narrower INDIVIDUAL / PARTNERSHIP / COMPANY enum.
function firmTypeFromCtb(ctb) {
  const s = (ctb || '').toLowerCase()
  if (s.includes('proprietor') || s.includes('individual')) return 'INDIVIDUAL'
  if (s.includes('partnership') || s.includes('llp') || s.includes('huf')) return 'PARTNERSHIP'
  if (s.includes('company') || s.includes('corporation') || s.includes('ltd')) return 'COMPANY'
  return null
}

const DOC_FIELDS = [
  { name: 'aadhaar', label: 'Aadhaar' },
  { name: 'pan', label: 'PAN' },
  { name: 'photo', label: 'Photo' },
  { name: 'shopGeoTag', label: 'Shop Geo Tag Photo' },
  { name: 'rentAgreement', label: 'Rent Agreement' },
  { name: 'landReceipts', label: 'Land Receipts' },
  { name: 'electricityBill', label: 'Electricity Bill' },
  { name: 'noc', label: 'NOC' },
]

const EMPTY_FIRM = {
  firmName: '',
  firmType: 'INDIVIDUAL',
  email: '',
  mobile: '',
  authorisedPerson: '',
  businessAddress: '',
}

const EMPTY_DOCS = {
  aadhaar: false,
  pan: false,
  photo: false,
  shopGeoTag: false,
  rentAgreement: false,
  landReceipts: false,
  electricityBill: false,
  noc: false,
  other: false,
  otherDescription: '',
}

export default function GstDetailModal({ open, onClose, onSaved, defaultClientId = '', lockClient = false }) {
  const [clients, setClients] = useState([])
  const fieldId = useId()
  const [selectedClientId, setSelectedClientId] = useState('')
  const [form, setForm] = useState(EMPTY_FIRM)
  const [docs, setDocs] = useState(EMPTY_DOCS)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [fetching, setFetching] = useState(false)
  const [portalInfo, setPortalInfo] = useState(null)
  const [portalUnavailable, setPortalUnavailable] = useState(false)

  const selectedClient = clients.find(c => c.id === selectedClientId)
  const selectedGstin = selectedClient?.gstin || ''

  async function handleFetchFromPortal() {
    setError('')
    setPortalInfo(null)
    if (!selectedGstin) {
      setError('Selected client has no GSTIN on file')
      return
    }
    setFetching(true)
    try {
      const res = await fetch(`/api/gst/search?gstin=${encodeURIComponent(selectedGstin)}`)
      const data = await res.json()
      if (!res.ok) {
        if (data.code === 'MASTERSINDIA_NOT_SUBSCRIBED') {
          setPortalUnavailable(true)
          setError('GSTIN lookup isn\'t included in the current Masters India subscription. Please enter firm details manually.')
        } else {
          setError(data.error || 'Failed to fetch from GST portal')
        }
        return
      }
      const d = data.data || {}
      setPortalInfo(d)
      setForm(prev => {
        const mappedType = firmTypeFromCtb(d.ctb)
        return {
          ...prev,
          firmName: d.lgnm || prev.firmName,
          firmType: mappedType || prev.firmType,
        }
      })
    } catch {
      setError('Network error while fetching from GST portal')
    } finally {
      setFetching(false)
    }
  }

  useEffect(() => {
    if (!open) return
    fetch('/api/clients?limit=500')
      .then(r => r.json())
      .then(data => setClients(data.clients || []))
      .catch(() => {})
  }, [open])

  // When opened with a defaultClientId, pre-select it
  useEffect(() => {
    if (open && defaultClientId) {
      setSelectedClientId(defaultClientId)
    }
  }, [open, defaultClientId])

  useEffect(() => {
    setPortalInfo(null)
    if (!selectedClientId) {
      setForm(EMPTY_FIRM)
      setDocs(EMPTY_DOCS)
      return
    }
    setLoading(true)
    fetch(`/api/gst-details?clientId=${selectedClientId}`)
      .then(r => r.json())
      .then(data => {
        const d = data.gstDetail
        if (d) {
          // Existing record — load it for editing
          setForm({
            firmName: d.firmName || '',
            firmType: d.firmType || 'INDIVIDUAL',
            email: d.email || '',
            mobile: d.mobile || '',
            authorisedPerson: d.authorisedPerson || '',
            businessAddress: d.businessAddress || '',
          })
          setDocs({
            aadhaar: !!d.aadhaar,
            pan: !!d.pan,
            photo: !!d.photo,
            shopGeoTag: !!d.shopGeoTag,
            rentAgreement: !!d.rentAgreement,
            landReceipts: !!d.landReceipts,
            electricityBill: !!d.electricityBill,
            noc: !!d.noc,
            other: !!d.other,
            otherDescription: d.otherDescription || '',
          })
        } else {
          // No existing record — auto-fill from client data
          const client = clients.find(c => c.id === selectedClientId)
          if (client) {
            setForm({
              firmName: client.clientName || '',
              firmType: 'INDIVIDUAL',
              email: client.email || '',
              mobile: client.phone || '',
              authorisedPerson: '',
              businessAddress: client.billingAddress || '',
            })
          } else {
            setForm(EMPTY_FIRM)
          }
          setDocs(EMPTY_DOCS)
        }
      })
      .finally(() => setLoading(false))
  }, [selectedClientId, clients])

  function toggleDoc(name) {
    setDocs(prev => ({ ...prev, [name]: !prev[name] }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!selectedClientId) {
      setError('Please select a client')
      return
    }
    setSaving(true)
    try {
      const payload = {
        clientId: selectedClientId,
        ...form,
        ...docs,
      }
      const res = await fetch('/api/gst-details', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Failed to save')
        return
      }
      onSaved?.(data.gstDetail)
      handleClose()
    } catch {
      setError('Network error')
    } finally {
      setSaving(false)
    }
  }

  function handleClose() {
    setSelectedClientId(lockClient ? defaultClientId : '')
    setForm(EMPTY_FIRM)
    setDocs(EMPTY_DOCS)
    setError('')
    setPortalInfo(null)
    setPortalUnavailable(false)
    onClose()
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="card w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 flex items-center justify-between border-b border-[var(--card-border)] bg-[var(--card-bg)] px-5 py-3">
          <h2 className="text-base font-bold text-[var(--foreground)]">GST Detail</h2>
          <button onClick={handleClose} className="rounded p-1 text-[var(--gray-500)] hover:bg-[var(--background)]">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-5">
          {error && <Alert variant="danger">{error}</Alert>}

          {/* Client selector */}
          <div>
            <label htmlFor={`${fieldId}-selectedClientId`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Client *</label>
            <select id={`${fieldId}-selectedClientId`}
              required
              value={selectedClientId}
              onChange={e => setSelectedClientId(e.target.value)}
              disabled={lockClient}
              className="form-input w-full disabled:bg-[var(--background)] disabled:text-[var(--gray-500)]"
            >
              <option value="">Select a client</option>
              {clients.map(c => (
                <option key={c.id} value={c.id}>{c.clientName} ({c.clientShortCode})</option>
              ))}
            </select>
          </div>

          {/* GSTIN + Fetch-from-portal */}
          {selectedClientId && (
            <div className="rounded-lg border border-[var(--card-border)] bg-[var(--background)] p-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-medium text-[var(--gray-500)]">GSTIN</div>
                  <div className="font-mono text-sm text-[var(--foreground)] truncate">
                    {selectedGstin || <span className="italic text-[var(--gray-500)]">No GSTIN on client record</span>}
                  </div>
                </div>
                {portalUnavailable ? (
                  <span className="text-xs text-[var(--gray-500)] italic whitespace-nowrap">
                    GST portal lookup unavailable
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleFetchFromPortal}
                    disabled={!selectedGstin || fetching}
                    className="flex items-center gap-2 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)] disabled:opacity-50 disabled:cursor-not-allowed"
                    title={selectedGstin ? 'Fetch taxpayer details from GST portal' : 'Add a GSTIN to the client record first'}
                  >
                    <RefreshCw size={13} className={fetching ? 'animate-spin' : ''} />
                    {fetching ? 'Fetching…' : 'Fetch from GST Portal'}
                  </button>
                )}
              </div>
              {portalInfo && (
                <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs sm:grid-cols-3">
                  <div>
                    <span className="text-[var(--gray-500)]">Status: </span>
                    <span className="font-medium text-[var(--foreground)]">{portalInfo.sts || '—'}</span>
                  </div>
                  <div>
                    <span className="text-[var(--gray-500)]">Type: </span>
                    <span className="font-medium text-[var(--foreground)]">{portalInfo.dty || '—'}</span>
                  </div>
                  <div>
                    <span className="text-[var(--gray-500)]">Reg. Date: </span>
                    <span className="font-medium text-[var(--foreground)]">{portalInfo.rgdt || '—'}</span>
                  </div>
                  <div className="col-span-2 sm:col-span-3">
                    <span className="text-[var(--gray-500)]">Constitution: </span>
                    <span className="font-medium text-[var(--foreground)]">{portalInfo.ctb || '—'}</span>
                  </div>
                  <div>
                    <span className="text-[var(--gray-500)]">State Jur.: </span>
                    <span className="font-medium text-[var(--foreground)]">{portalInfo.stj || '—'}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-[var(--gray-500)]">Central Jur.: </span>
                    <span className="font-medium text-[var(--foreground)]">{portalInfo.ctj || '—'}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Firm Details */}
          <div>
            <h3 className="mb-3 text-sm font-bold text-[var(--foreground)]">Firm Details</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <input
                placeholder="Firm Name *"
                required
                value={form.firmName}
                onChange={e => setForm({ ...form, firmName: e.target.value })}
                className="form-input"
              />
              <select
                required
                value={form.firmType}
                onChange={e => setForm({ ...form, firmType: e.target.value })}
                className="form-input"
              >
                <option value="INDIVIDUAL">Individual</option>
                <option value="PARTNERSHIP">Partnership</option>
                <option value="COMPANY">Company</option>
              </select>
              <input
                type="email"
                placeholder="Email *"
                required
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                className="form-input"
              />
              <input
                placeholder="Mobile *"
                required
                value={form.mobile}
                onChange={e => setForm({ ...form, mobile: e.target.value })}
                className="form-input"
              />
              <input
                placeholder="Authorised Person *"
                required
                value={form.authorisedPerson}
                onChange={e => setForm({ ...form, authorisedPerson: e.target.value })}
                className="form-input sm:col-span-2"
              />
              <textarea
                placeholder="Business Address *"
                required
                rows={3}
                value={form.businessAddress}
                onChange={e => setForm({ ...form, businessAddress: e.target.value })}
                className="form-input sm:col-span-2"
              />
            </div>
          </div>

          {/* Documents — checkboxes only (back office handles files manually) */}
          <div>
            <h3 className="mb-1 text-sm font-bold text-[var(--foreground)]">Documents Provided</h3>
            <p className="mb-3 text-xs text-[var(--gray-500)]">Back office will handle the actual document files manually.</p>
            {loading && <p className="text-xs text-[var(--gray-500)]">Loading existing data…</p>}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {DOC_FIELDS.map(f => (
                <label
                  key={f.name}
                  className="flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--card-border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] hover:bg-[var(--primary-light)]"
                >
                  <input
                    type="checkbox"
                    checked={!!docs[f.name]}
                    onChange={() => toggleDoc(f.name)}
                    className="size-4 accent-[var(--primary)]"
                  />
                  <span>{f.label}</span>
                </label>
              ))}

              {/* Other — checkbox + free text input */}
              <div className="rounded-lg border border-[var(--card-border)] bg-[var(--background)] px-3 py-2 sm:col-span-2">
                <label className="flex cursor-pointer items-center gap-2 text-sm text-[var(--foreground)]">
                  <input
                    type="checkbox"
                    checked={!!docs.other}
                    onChange={() => toggleDoc('other')}
                    className="size-4 accent-[var(--primary)]"
                  />
                  <span>Other</span>
                </label>
                <input
                  type="text"
                  placeholder="Type of document (e.g. Trade Licence, Property Tax Receipt)"
                  value={docs.otherDescription}
                  onChange={e => setDocs({ ...docs, otherDescription: e.target.value })}
                  disabled={!docs.other}
                  className="form-input mt-2 w-full disabled:opacity-50"
                />
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2 border-t border-[var(--card-border)] pt-4">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-lg bg-[var(--background)] px-4 py-2 text-sm font-medium text-[var(--gray-500)] hover:bg-[var(--gray-100)] dark:bg-[var(--card-bg)] dark:hover:bg-[var(--primary-light)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn btn-primary disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Save GST Detail'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
