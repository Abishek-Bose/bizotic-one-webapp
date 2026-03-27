'use client'

import { useState, useEffect } from 'react'
import { X } from 'lucide-react'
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
  clientShortCode: '',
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
}

export default function AddClientForm({ client, bdms, onClose, onSaved }) {
  const toast = useToast()
  const isEdit = !!client

  const [form, setForm] = useState({ ...INITIAL_FORM })
  const [tab, setTab] = useState('gst')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (client) {
      setForm({
        clientName: client.clientName || '',
        clientShortCode: client.clientShortCode || '',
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
      })
    }
  }, [client])

  const set = (field, value) => setForm(prev => ({ ...prev, [field]: value }))

  const handleSubmit = async (e, saveAndNew = false) => {
    e.preventDefault()
    setError('')
    setSaving(true)

    try {
      const body = {
        clientName: form.clientName.trim(),
        clientShortCode: form.clientShortCode.trim().toUpperCase(),
        bdmId: form.bdmId,
        gstin: form.gstin.trim() || null,
        gstRegistrationType: form.gstRegistrationType || null,
        state: form.state || null,
        email: form.email.trim() || null,
        phone: form.phone.trim() || null,
        billingAddress: form.billingAddress.trim() || null,
        shippingAddress: form.shippingAddress.trim() || null,
        creditLimit: form.creditLimit !== '' ? parseFloat(form.creditLimit) : null,
        openingBalance: form.openingBalance !== '' ? parseFloat(form.openingBalance) : 0,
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

  const inputClass = 'w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 outline-none focus:border-zinc-900 dark:focus:border-zinc-400'
  const labelClass = 'block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-xl"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 px-5 py-3.5">
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {isEdit ? 'Edit Party' : 'Add New Party'}
          </h3>
          <button onClick={onClose} className="rounded p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200">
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
          <div className="flex gap-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 p-1 w-fit">
            {[
              { key: 'gst', label: 'GST & Address' },
              { key: 'credit', label: 'Credit & Balance' },
              { key: 'additional', label: 'Additional Fields' },
            ].map(t => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
                  tab === t.key
                    ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-100 shadow-sm'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-300'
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
              </div>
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
                <p className="mt-1 text-xs text-zinc-400 dark:text-zinc-500">Maximum credit allowed for this party</p>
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
                <p className="mt-1 text-xs text-zinc-400 dark:text-zinc-500">Starting balance for this party</p>
              </div>
            </div>
          )}

          {/* Additional Fields Tab */}
          {tab === 'additional' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>
                  Short Code <span className="text-red-500">*</span>
                </label>
                <input
                  required
                  value={form.clientShortCode}
                  onChange={e => set('clientShortCode', e.target.value.toUpperCase())}
                  placeholder="e.g. ABCM"
                  className={inputClass}
                />
                <p className="mt-1 text-xs text-zinc-400 dark:text-zinc-500">Unique identifier code for this party</p>
              </div>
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
                  {bdms.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Footer Buttons */}
          <div className="flex justify-end gap-2 pt-4 border-t border-zinc-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-zinc-100 dark:bg-zinc-800 px-4 py-2 text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700"
            >
              Cancel
            </button>
            {!isEdit && (
              <button
                type="button"
                disabled={saving}
                onClick={e => handleSubmit(e, true)}
                className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-700 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save & New'}
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-sm font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50"
            >
              {saving ? 'Saving...' : isEdit ? 'Update' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
