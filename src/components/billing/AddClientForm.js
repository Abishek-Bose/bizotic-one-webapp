'use client'

import { useState, useEffect } from 'react'
import { X, Plus, Trash2, MapPin, Star } from 'lucide-react'
import { useToast } from '@/components/Toast'

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand',
  'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab',
  'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry',
]

const GST_TYPES = ['Unregistered', 'Registered', 'Composition']

const INITIAL_FORM = {
  clientName: '',
  bdmId: '',
  gstin: '',
  gstRegistrationType: '',
  state: '',
  email: '',
  phone: '',
  billingAddress: '',
  shippingAddress: '',
  creditLimit: '',
  openingBalance: '',
  paymentTerms: '',
  customFields: [],
}

const PAYMENT_TERMS = ['Due on Receipt', 'Net 7', 'Net 15', 'Net 30', 'Net 45', 'Net 60', 'Net 90']

export default function AddClientForm({ client, bdms, onClose, onSaved, hideBdmField = false }) {
  const toast = useToast()
  const isEdit = !!client

  const [form, setForm] = useState({ ...INITIAL_FORM })
  const [tab, setTab] = useState('gst')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [addresses, setAddresses] = useState([])
  const [newAddrLabel, setNewAddrLabel] = useState('')
  const [newAddrText, setNewAddrText] = useState('')

  useEffect(() => {
    if (client) {
      const cf = Array.isArray(client.customFields) ? client.customFields
               : client.customFields && typeof client.customFields === 'object'
                 ? Object.entries(client.customFields).map(([key, value]) => ({ key, value: String(value) }))
                 : []
      setForm({
        clientName: client.clientName || '',
        bdmId: client.bdmId || client.bdm?.id || '',
        gstin: client.gstin || '',
        gstRegistrationType: client.gstRegistrationType || '',
        state: client.state || '',
        email: client.email || '',
        phone: client.phone || '',
        billingAddress: client.billingAddress || '',
        shippingAddress: client.shippingAddress || '',
        creditLimit: client.creditLimit != null ? String(client.creditLimit) : '',
        openingBalance: client.openingBalance != null ? String(client.openingBalance) : '',
        paymentTerms: client.paymentTerms || '',
        customFields: cf,
      })
      // Load saved shipping addresses for existing clients
      fetch(`/api/clients/${client.id}/addresses`)
        .then(r => r.ok ? r.json() : { addresses: [] })
        .then(d => setAddresses(d.addresses || []))
        .catch(() => {})
    }
  }, [client])

  async function addAddress() {
    if (!client?.id) { setError('Save the party first to add multiple addresses'); return }
    if (!newAddrLabel.trim() || !newAddrText.trim()) return
    const res = await fetch(`/api/clients/${client.id}/addresses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ label: newAddrLabel, address: newAddrText }),
    })
    const data = await res.json()
    if (res.ok) {
      setAddresses(a => [...a, data.address])
      setNewAddrLabel('')
      setNewAddrText('')
    }
  }

  async function removeAddress(addrId) {
    await fetch(`/api/clients/${client.id}/addresses/${addrId}`, { method: 'DELETE' })
    setAddresses(a => a.filter(x => x.id !== addrId))
  }

  async function setDefaultAddress(addrId) {
    await fetch(`/api/clients/${client.id}/addresses/${addrId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isDefault: true }),
    })
    setAddresses(a => a.map(x => ({ ...x, isDefault: x.id === addrId })))
  }

  function addCustomField() {
    setForm(p => ({ ...p, customFields: [...p.customFields, { key: '', value: '' }] }))
  }
  function updateCustomField(idx, field, val) {
    setForm(p => ({
      ...p,
      customFields: p.customFields.map((cf, i) => i === idx ? { ...cf, [field]: val } : cf),
    }))
  }
  function removeCustomField(idx) {
    setForm(p => ({ ...p, customFields: p.customFields.filter((_, i) => i !== idx) }))
  }

  const set = (field, value) => setForm(prev => ({ ...prev, [field]: value }))

  const handleSubmit = async (e, saveAndNew = false) => {
    e.preventDefault()
    setError('')
    setSaving(true)

    try {
      // Pack custom fields as object {key: value} for storage
      const cfObj = (form.customFields || [])
        .filter(c => c.key?.trim())
        .reduce((acc, c) => ({ ...acc, [c.key.trim()]: c.value }), {})

      const body = {
        clientName: form.clientName.trim(),
        ...(hideBdmField ? {} : { bdmId: form.bdmId }),
        gstin: form.gstin.trim() || null,
        gstRegistrationType: form.gstRegistrationType || null,
        state: form.state || null,
        email: form.email.trim() || null,
        phone: form.phone.trim() || null,
        billingAddress: form.billingAddress.trim() || null,
        shippingAddress: form.shippingAddress.trim() || null,
        creditLimit: form.creditLimit !== '' ? parseFloat(form.creditLimit) : null,
        openingBalance: form.openingBalance !== '' ? parseFloat(form.openingBalance) : 0,
        paymentTerms: form.paymentTerms || null,
        customFields: Object.keys(cfObj).length > 0 ? cfObj : null,
      }

      const url = isEdit ? `/api/clients/${client.id}` : '/api/clients'
      const res = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Failed to save client')
        return
      }

      toast.success(isEdit ? 'Party updated' : 'Party created')

      if (saveAndNew && !isEdit) {
        setForm({ ...INITIAL_FORM })
        setTab('gst')
        setError('')
        onSaved(data.client, true)
      } else {
        onSaved(data.client, false)
      }
    } catch {
      setError('Network error')
    } finally {
      setSaving(false)
    }
  }

  const inputClass = 'w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] placeholder-[var(--gray-500)] dark:placeholder-[var(--gray-500)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]'
  const labelClass = 'block text-sm font-medium text-[var(--foreground)] mb-1.5'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl border border-[var(--card-border)] bg-[var(--card-bg)] shadow-xl"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--card-border)] px-5 py-3.5">
          <h3 className="text-sm font-semibold text-[var(--foreground)]">
            {isEdit ? 'Edit Party' : 'Add New Party'}
          </h3>
          <button onClick={onClose} className="rounded p-1 text-[var(--gray-500)] hover:text-[var(--foreground)] dark:hover:text-[var(--foreground)]">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          {error && (
            <div className="rounded-lg bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 px-4 py-3 text-sm text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          {/* Top Fields */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className={labelClass}>
                Party Name <span className="text-red-500">*</span>
              </label>
              <input
                required
                value={form.clientName}
                onChange={e => set('clientName', e.target.value)}
                placeholder="Enter party name"
                className={inputClass}
              />
            </div>
            {!hideBdmField && (
              <div>
                <label className={labelClass}>
                  Assigned BDM <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={form.bdmId}
                  onChange={e => set('bdmId', e.target.value)}
                  className={inputClass}
                >
                  <option value="">Select BDM</option>
                  {(bdms || []).map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className={labelClass}>GSTIN</label>
              <input
                value={form.gstin}
                onChange={e => set('gstin', e.target.value.toUpperCase())}
                placeholder="e.g. 22AAAAA0000A1Z5"
                maxLength={15}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Phone Number</label>
              <input
                value={form.phone}
                onChange={e => set('phone', e.target.value)}
                placeholder="e.g. 9876543210"
                className={inputClass}
              />
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 rounded-lg bg-[var(--background)] p-1 w-fit">
            {[
              { key: 'gst', label: 'GST & Address' },
              { key: 'credit', label: 'Credit & Balance' },
              { key: 'extra', label: 'Additional Fields' },
            ].map(t => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
                  tab === t.key
                    ? 'bg-white dark:bg-[var(--background)] text-[var(--foreground)] shadow-sm'
                    : 'text-[var(--gray-500)] hover:text-[var(--foreground)] dark:hover:text-[var(--foreground)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* GST & Address Tab */}
          {tab === 'gst' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>GST Type</label>
                  <select
                    value={form.gstRegistrationType}
                    onChange={e => set('gstRegistrationType', e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Select GST Type</option>
                    {GST_TYPES.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>State</label>
                  <select
                    value={form.state}
                    onChange={e => set('state', e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Select State</option>
                    {INDIAN_STATES.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={e => set('email', e.target.value)}
                    placeholder="client@example.com"
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label className={labelClass}>Billing Address</label>
                <textarea
                  value={form.billingAddress}
                  onChange={e => set('billingAddress', e.target.value)}
                  placeholder="Enter billing address"
                  rows={3}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Shipping Address</label>
                <textarea
                  value={form.shippingAddress}
                  onChange={e => set('shippingAddress', e.target.value)}
                  placeholder="Enter shipping address (leave blank if same as billing)"
                  rows={3}
                  className={inputClass}
                />
                <p className="mt-1 text-xs text-[var(--gray-500)]">Default ship-to. Add more locations below.</p>
              </div>

              {/* Additional shipping addresses (only after save) */}
              {isEdit && (
                <div className="rounded-lg border border-[var(--card-border)] p-3">
                  <p className="text-xs font-semibold mb-2 flex items-center gap-1.5" style={{ color: 'var(--foreground)' }}>
                    <MapPin size={13} /> Additional Ship-to Addresses ({addresses.length})
                  </p>
                  {addresses.length > 0 && (
                    <ul className="space-y-1.5 mb-2">
                      {addresses.map(a => (
                        <li key={a.id} className="flex items-start justify-between gap-2 rounded-md p-2" style={{ background: 'var(--background)' }}>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-semibold" style={{ color: 'var(--foreground)' }}>{a.label}</span>
                              {a.isDefault && (
                                <span className="rounded-full px-1.5 py-0.5 text-[9px] font-semibold" style={{ background: 'var(--primary-light)', color: 'var(--primary)' }}>DEFAULT</span>
                              )}
                            </div>
                            <p className="text-xs mt-0.5" style={{ color: 'var(--gray-500)' }}>{a.address}</p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {!a.isDefault && (
                              <button type="button" onClick={() => setDefaultAddress(a.id)} className="rounded p-1 text-[var(--gray-500)] hover:text-[var(--primary)]" title="Set default">
                                <Star size={12} />
                              </button>
                            )}
                            <button type="button" onClick={() => removeAddress(a.id)} className="rounded p-1 text-[var(--gray-500)] hover:text-[var(--danger)]" title="Remove">
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      value={newAddrLabel}
                      onChange={e => setNewAddrLabel(e.target.value)}
                      placeholder="Label (e.g. Warehouse)"
                      className={inputClass + ' sm:col-span-1'}
                    />
                    <input
                      value={newAddrText}
                      onChange={e => setNewAddrText(e.target.value)}
                      placeholder="Address"
                      className={inputClass + ' sm:col-span-2'}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={addAddress}
                    disabled={!newAddrLabel.trim() || !newAddrText.trim()}
                    className="mt-2 flex items-center gap-1 rounded-md border border-[var(--card-border)] px-2.5 py-1 text-xs font-medium hover:bg-[var(--background)] disabled:opacity-40"
                  >
                    <Plus size={12} /> Add address
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Credit & Balance Tab */}
          {tab === 'credit' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Credit Limit (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.creditLimit}
                  onChange={e => set('creditLimit', e.target.value)}
                  placeholder="0.00"
                  className={inputClass}
                />
                <p className="mt-1 text-xs text-[var(--gray-500)]">Maximum credit allowed for this party</p>
              </div>
              <div>
                <label className={labelClass}>Opening Balance (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  value={form.openingBalance}
                  onChange={e => set('openingBalance', e.target.value)}
                  placeholder="0.00"
                  className={inputClass}
                />
                <p className="mt-1 text-xs text-[var(--gray-500)]">Starting balance — added to live balance calc</p>
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Payment Terms</label>
                <select
                  value={form.paymentTerms}
                  onChange={e => set('paymentTerms', e.target.value)}
                  className={inputClass}
                >
                  <option value="">Select payment terms</option>
                  {PAYMENT_TERMS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
                <p className="mt-1 text-xs text-[var(--gray-500)]">Used to auto-fill due date on new invoices</p>
              </div>
            </div>
          )}

          {/* Additional Fields Tab */}
          {tab === 'extra' && (
            <div className="space-y-3">
              <p className="text-xs" style={{ color: 'var(--gray-500)' }}>
                Capture custom info per party (e.g. PAN, Vehicle No., Aadhaar last-4, License No).
              </p>
              {form.customFields.length === 0 && (
                <p className="text-sm" style={{ color: 'var(--gray-500)' }}>No custom fields yet.</p>
              )}
              {form.customFields.map((cf, idx) => (
                <div key={idx} className="grid grid-cols-[1fr_2fr_auto] gap-2 items-center">
                  <input
                    value={cf.key}
                    onChange={e => updateCustomField(idx, 'key', e.target.value)}
                    placeholder="Field name"
                    className={inputClass}
                  />
                  <input
                    value={cf.value}
                    onChange={e => updateCustomField(idx, 'value', e.target.value)}
                    placeholder="Value"
                    className={inputClass}
                  />
                  <button type="button" onClick={() => removeCustomField(idx)} className="rounded p-1.5 text-[var(--gray-500)] hover:text-[var(--danger)]">
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={addCustomField}
                className="flex items-center gap-1 rounded-md border border-dashed border-[var(--card-border)] px-3 py-1.5 text-xs font-medium text-[var(--gray-500)] hover:border-[var(--primary)] hover:text-[var(--foreground)]"
              >
                <Plus size={12} /> Add field
              </button>
            </div>
          )}

{/* Footer Buttons */}
          <div className="flex justify-end gap-2 pt-4 border-t border-[var(--card-border)]">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-[var(--background)] px-4 py-2 text-sm font-medium text-[var(--gray-500)] hover:bg-[var(--gray-100)] dark:hover:bg-[var(--primary-light)]"
            >
              Cancel
            </button>
            {!isEdit && (
              <button
                type="button"
                disabled={saving}
                onClick={e => handleSubmit(e, true)}
                className="rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-4 py-2 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--background)] dark:hover:bg-[var(--primary-light)] disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save & New'}
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--primary-hover)] disabled:opacity-50"
            >
              {saving ? 'Saving...' : isEdit ? 'Update' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
