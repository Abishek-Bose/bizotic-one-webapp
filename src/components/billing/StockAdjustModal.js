'use client'

import { useState, useId, useEffect } from 'react'
import { X, Plus, Minus } from 'lucide-react'

const REASONS = [
  { key: 'OPENING_STOCK',      label: 'Opening Stock' },
  { key: 'CORRECTION',         label: 'Stock Count Correction' },
  { key: 'DAMAGE',             label: 'Damaged' },
  { key: 'THEFT',              label: 'Lost / Theft' },
  { key: 'RETURN_TO_SUPPLIER', label: 'Returned to Supplier' },
  { key: 'MANUAL',             label: 'Other' },
]

export default function StockAdjustModal({ item, onClose, onSaved }) {
  const [direction, setDirection] = useState('add') // 'add' | 'remove'
  const [qty, setQty] = useState('')

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [onClose])
  const fieldId = useId()
  const [reason, setReason] = useState('CORRECTION')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const numericQty = parseFloat(qty) || 0
  const delta = direction === 'add' ? numericQty : -numericQty
  const newStock = (item.stockQty || 0) + delta

  async function handleSave() {
    setError('')
    if (numericQty <= 0) { setError('Enter a quantity greater than 0'); return }
    setSaving(true)
    try {
      const res = await fetch(`/api/items/${item.id}/adjust-stock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ qtyChange: delta, reason, notes }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Failed to adjust')
        setSaving(false)
        return
      }
      onSaved(newStock)
    } catch {
      setError('Network error')
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-xl border border-[var(--card-border)] bg-[var(--card-bg)] p-5 shadow-xl">
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-base font-bold" style={{ color: 'var(--foreground)' }}>Adjust Stock</h3>
          <button onClick={onClose} className="p-1 rounded hover:bg-[var(--background)]">
            <X size={16} style={{ color: 'var(--gray-500)' }} />
          </button>
        </div>
        <p className="text-xs mb-4" style={{ color: 'var(--gray-500)' }}>
          {item.name} · current stock: <strong>{item.stockQty} {item.unit?.shortName || ''}</strong>
        </p>

        {/* Direction toggle */}
        <div className="grid grid-cols-2 gap-2 mb-4">
          <button
            onClick={() => setDirection('add')}
            className="flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-medium border"
            style={{
              borderColor: direction === 'add' ? 'var(--success)' : 'var(--card-border)',
              background: direction === 'add' ? 'var(--success-light)' : 'transparent',
              color: direction === 'add' ? 'var(--success)' : 'var(--foreground)',
            }}
          >
            <Plus size={16} /> Add Stock
          </button>
          <button
            onClick={() => setDirection('remove')}
            className="flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-medium border"
            style={{
              borderColor: direction === 'remove' ? 'var(--danger)' : 'var(--card-border)',
              background: direction === 'remove' ? 'var(--danger-light)' : 'transparent',
              color: direction === 'remove' ? 'var(--danger)' : 'var(--foreground)',
            }}
          >
            <Minus size={14} /> Remove Stock
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label htmlFor={`${fieldId}-qty`} className="block text-xs font-medium mb-1" style={{ color: 'var(--gray-500)' }}>Quantity</label>
            <input id={`${fieldId}-qty`}
              type="number" min="0" step="0.01" value={qty}
              onChange={e => setQty(e.target.value)}
              placeholder="0"
              className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              autoFocus
            />
          </div>
          <div>
            <label htmlFor={`${fieldId}-reason`} className="block text-xs font-medium mb-1" style={{ color: 'var(--gray-500)' }}>Reason</label>
            <select id={`${fieldId}-reason`}
              value={reason} onChange={e => setReason(e.target.value)}
              className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
            >
              {REASONS.map(r => <option key={r.key} value={r.key}>{r.label}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor={`${fieldId}-notes`} className="block text-xs font-medium mb-1" style={{ color: 'var(--gray-500)' }}>Notes (optional)</label>
            <input id={`${fieldId}-notes`}
              type="text" value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="e.g. Box damaged in transit"
              className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
            />
          </div>
        </div>

        {/* Preview */}
        {numericQty > 0 && (
          <div className="mt-4 rounded-lg p-3 text-sm" style={{ background: 'var(--background)' }}>
            New stock: <strong style={{ color: newStock < 0 ? 'var(--danger)' : 'var(--foreground)' }}>
              {newStock.toFixed(2)} {item.unit?.shortName || ''}
            </strong>
            {newStock < 0 && <span className="ml-2 text-xs" style={{ color: 'var(--danger)' }}>(will go negative)</span>}
          </div>
        )}

        {error && <p className="mt-3 text-sm" style={{ color: 'var(--danger)' }}>{error}</p>}

        <div className="flex justify-end gap-2 mt-5">
          <button onClick={onClose} className="btn btn-sm" style={{ background: 'var(--background)', color: 'var(--foreground)' }}>Cancel</button>
          <button onClick={handleSave} disabled={saving || numericQty <= 0} className="btn btn-primary btn-sm">
            {saving ? 'Saving...' : 'Apply Adjustment'}
          </button>
        </div>
      </div>
    </div>
  )
}
