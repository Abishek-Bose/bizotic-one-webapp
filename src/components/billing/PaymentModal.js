'use client'

import { useState, useEffect } from 'react'
import { X, Search, Upload } from 'lucide-react'
import { useToast } from '@/components/Toast'

const PAYMENT_TYPES = ['Cash', 'UPI', 'Bank Transfer', 'Cheque']

export default function PaymentModal({
  direction = 'IN',
  invoiceId = null,
  clientId = null,
  clientName = '',
  defaultAmount = 0,
  onClose,
  onSaved,
}) {
  const toast = useToast()
  const [form, setForm] = useState({
    clientId: clientId || '',
    clientSearch: clientName || '',
    amount: defaultAmount || '',
    mode: 'Cash',
    receiptNo: '',
    description: '',
    attachmentUrl: '',
    paidAt: new Date().toISOString().split('T')[0],
  })
  const [clients, setClients] = useState([])
  const [showClients, setShowClients] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  // Generate receipt number on mount
  useEffect(() => {
    const prefix = direction === 'IN' ? 'RIN' : 'ROUT'
    const rand = Date.now().toString(36).toUpperCase().slice(-6)
    setForm(prev => ({ ...prev, receiptNo: `${prefix}-${rand}` }))
  }, [direction])

  const searchClients = async (term) => {
    setForm(prev => ({ ...prev, clientSearch: term, clientId: '' }))
    if (term.length < 2) {
      setClients([])
      setShowClients(false)
      return
    }
    try {
      const res = await fetch(`/api/clients?search=${encodeURIComponent(term)}&limit=8`)
      const data = await res.json()
      setClients(data.clients || [])
      setShowClients(true)
    } catch {
      setClients([])
    }
  }

  const selectClient = (client) => {
    setForm(prev => ({ ...prev, clientId: client.id, clientSearch: client.clientName }))
    setShowClients(false)
  }

  const handleUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch('/api/upload', { method: 'POST', body: formData })
      const data = await res.json()
      if (data.url) {
        setForm(prev => ({ ...prev, attachmentUrl: data.url }))
        toast.success('Receipt uploaded')
      }
    } catch {
      toast.error('Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!form.clientId && !invoiceId) {
      setError('Please select a party')
      return
    }
    if (!form.amount || parseFloat(form.amount) <= 0) {
      setError('Amount must be greater than 0')
      return
    }

    setSaving(true)
    try {
      const body = {
        clientId: form.clientId || clientId,
        invoiceId: invoiceId || null,
        amount: parseFloat(form.amount),
        mode: form.mode,
        direction,
        receiptNo: form.receiptNo,
        description: form.description || null,
        attachmentUrl: form.attachmentUrl || null,
        paidAt: new Date(form.paidAt).toISOString(),
      }

      // If linked to an invoice, use the billing payment endpoint
      const url = invoiceId
        ? `/api/billing/${invoiceId}/payment`
        : '/api/payments'

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Failed to save payment')
        return
      }

      toast.success(`Payment ${direction === 'IN' ? 'received' : 'recorded'}`)
      onSaved?.(data.payment || data)
    } catch {
      setError('Network error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div
        className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-none sm:rounded-xl border-0 sm:border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-xl mx-2 sm:mx-auto"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 px-4 sm:px-5 py-3.5">
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {direction === 'IN' ? 'Payment In' : 'Payment Out'}
          </h3>
          <button onClick={onClose} className="rounded p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 px-4 py-3 text-sm text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          {/* Party Search */}
          {!clientId && (
            <div className="relative">
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Party <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  value={form.clientSearch}
                  onChange={e => searchClients(e.target.value)}
                  placeholder="Search by name or phone"
                  className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 pl-8 pr-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
                />
                <Search size={14} className="absolute left-2.5 top-2.5 text-zinc-400" />
              </div>
              {showClients && clients.length > 0 && (
                <div className="absolute z-20 top-full mt-1 w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-lg max-h-40 overflow-y-auto">
                  {clients.map(c => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => selectClient(c)}
                      className="w-full text-left px-3 py-2 text-sm hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
                    >
                      {c.clientName} <span className="text-zinc-400 text-xs">{c.phone || ''}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {clientId && (
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Party</label>
              <p className="text-sm text-zinc-900 dark:text-zinc-100 bg-zinc-50 dark:bg-zinc-800 rounded-lg px-3 py-2">
                {clientName}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Receipt No */}
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Receipt No</label>
              <input
                value={form.receiptNo}
                onChange={e => setForm(prev => ({ ...prev, receiptNo: e.target.value }))}
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none"
              />
            </div>

            {/* Date */}
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Date</label>
              <input
                type="date"
                value={form.paidAt}
                onChange={e => setForm(prev => ({ ...prev, paidAt: e.target.value }))}
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
              />
            </div>
          </div>

          {/* Payment Type */}
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Payment Type</label>
            <select
              value={form.mode}
              onChange={e => setForm(prev => ({ ...prev, mode: e.target.value }))}
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
            >
              {PAYMENT_TYPES.map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          {/* Amount */}
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
              Amount <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.amount}
              onChange={e => setForm(prev => ({ ...prev, amount: e.target.value }))}
              placeholder="0.00"
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Description</label>
            <textarea
              value={form.description}
              onChange={e => setForm(prev => ({ ...prev, description: e.target.value }))}
              rows={2}
              placeholder="Add description..."
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 outline-none focus:border-zinc-900 dark:focus:border-zinc-400 resize-none"
            />
          </div>

          {/* Attachment */}
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Attachment</label>
            <label className="flex items-center gap-2 cursor-pointer rounded-lg border border-dashed border-zinc-300 dark:border-zinc-700 px-4 py-3 text-sm text-zinc-500 dark:text-zinc-400 hover:border-zinc-400 dark:hover:border-zinc-600">
              <Upload size={16} />
              {uploading ? 'Uploading...' : form.attachmentUrl ? 'Receipt uploaded' : 'Upload receipt'}
              <input type="file" accept="image/*,.pdf" onChange={handleUpload} className="hidden" />
            </label>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-zinc-100 dark:bg-zinc-800 px-4 py-2 text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-sm font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
