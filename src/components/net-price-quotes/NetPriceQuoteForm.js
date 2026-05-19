'use client'

import { useEffect, useMemo, useRef, useState, useId } from 'react'
import { Plus, Trash2, X, Search } from 'lucide-react'
import BottomSheet from '@/components/mobile/BottomSheet'
import { useToast } from '@/components/Toast'

function blankItem() {
  return {
    itemId: null,
    description: '',
    hsnCode: '',
    qty: 1,
    unit: '',
    rate: 0,
    taxPercent: 0,
    discountPercent: 0,
  }
}

function num(v) { return Number(v) || 0 }

function round(n) { return Math.round(n * 100) / 100 }

function calcLine(it) {
  const gross = num(it.rate) * num(it.qty)
  const discount = round(gross * num(it.discountPercent) / 100)
  const taxable = round(gross - discount)
  const tax = round(taxable * num(it.taxPercent) / 100)
  const total = round(taxable + tax)
  return { gross: round(gross), discount, taxable, tax, total }
}

// ──────────────────────────────────────────
// Inline client picker — searches /api/clients
// ──────────────────────────────────────────
function ClientPicker({ value, onChange }) {
  const [query, setQuery] = useState(value?.clientName || '')
  const fieldId = useId()
  const [results, setResults] = useState([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const wrapRef = useRef(null)

  useEffect(() => {
    if (value) setQuery(value.clientName)
  }, [value])

  useEffect(() => {
    function onClick(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  useEffect(() => {
    if (!open || query.length < 2 || (value && query === value.clientName)) return
    const ctrl = new AbortController()
    setLoading(true)
    fetch(`/api/clients?search=${encodeURIComponent(query)}&limit=8&picker=true`, { signal: ctrl.signal })
      .then(r => r.json())
      .then(d => setResults(d.clients || []))
      .catch(() => {})
      .finally(() => setLoading(false))
    return () => ctrl.abort()
  }, [query, open, value])

  return (
    <div ref={wrapRef} className="relative">
      <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--gray-500)]" />
      <input
        value={query}
        onFocus={() => setOpen(true)}
        onChange={e => { setQuery(e.target.value); setOpen(true); if (value) onChange(null) }}
        placeholder="Search clients by name..."
        className="form-input w-full pl-9"
      />
      {open && query.length >= 2 && (
        <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-60 overflow-y-auto rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] shadow-lg">
          {loading && <div className="px-3 py-2 text-xs text-[var(--gray-500)]">Searching…</div>}
          {!loading && results.length === 0 && (
            <div className="px-3 py-2 text-xs text-[var(--gray-500)]">No clients found</div>
          )}
          {results.map(c => (
            <button
              key={c.id}
              type="button"
              onClick={() => { onChange(c); setQuery(c.clientName); setOpen(false) }}
              className="block w-full px-3 py-2 text-left text-sm hover:bg-[var(--gray-100)]"
            >
              <div className="font-medium text-[var(--foreground)]">{c.clientName}</div>
              <div className="text-xs text-[var(--gray-500)]">
                {c.clientShortCode}{c.state ? ` · ${c.state}` : ''}{c.gstin ? ` · ${c.gstin}` : ''}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ──────────────────────────────────────────
// Inline item picker for each line — sets description, hsn, unit, rate, tax
// ──────────────────────────────────────────
function ItemDescriptionCell({ value, onChange, onPick }) {
  const [results, setResults] = useState([])
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)

  useEffect(() => {
    function onClick(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  useEffect(() => {
    if (!open || (value || '').length < 2) { setResults([]); return }
    const ctrl = new AbortController()
    fetch(`/api/items?search=${encodeURIComponent(value)}&limit=6`, { signal: ctrl.signal })
      .then(r => r.json())
      .then(d => setResults(d.items || []))
      .catch(() => {})
    return () => ctrl.abort()
  }, [value, open])

  return (
    <div ref={wrapRef} className="relative">
      <input
        value={value || ''}
        onChange={e => { onChange(e.target.value); setOpen(true) }}
        onFocus={() => setOpen(true)}
        placeholder="Item or description"
        className="form-input w-full text-sm"
      />
      {open && results.length > 0 && (
        <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-48 overflow-y-auto rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] shadow-lg">
          {results.map(it => (
            <button
              key={it.id}
              type="button"
              onClick={() => { onPick(it); setOpen(false) }}
              className="block w-full px-3 py-1.5 text-left text-sm hover:bg-[var(--gray-100)]"
            >
              <span className="font-medium text-[var(--foreground)]">{it.name}</span>
              <span className="ml-2 text-xs text-[var(--gray-500)]">
                ₹{it.salePrice ?? 0}{it.taxRate ? ` · ${it.taxRate}%` : ''}{it.hsnCode ? ` · HSN ${it.hsnCode}` : ''}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function NetPriceQuoteForm({ quote, onClose, onSaved }) {
  const toast = useToast()
  const editing = Boolean(quote?.id)

  const [client, setClient] = useState(quote?.client || null)
  const [validUntil, setValidUntil] = useState(quote?.validUntil ? String(quote.validUntil).slice(0, 10) : '')
  const [notes, setNotes] = useState(quote?.notes || '')
  const [items, setItems] = useState(() => {
    if (quote?.items?.length) {
      return quote.items.map(i => ({
        itemId: i.itemId,
        description: i.description,
        hsnCode: i.hsnCode || '',
        qty: i.qty,
        unit: i.unit || '',
        rate: i.rate,
        taxPercent: i.taxPercent || 0,
        discountPercent: i.discountPercent || 0,
      }))
    }
    return [blankItem()]
  })
  const [saving, setSaving] = useState(false)

  // Fetch full quote with items if we only have the row summary
  useEffect(() => {
    if (!editing || quote?.items) return
    fetch(`/api/net-price-quotes/${quote.id}`)
      .then(r => r.json())
      .then(d => {
        if (!d.quote) return
        setClient(d.quote.client)
        setValidUntil(d.quote.validUntil ? String(d.quote.validUntil).slice(0, 10) : '')
        setNotes(d.quote.notes || '')
        setItems((d.quote.items || []).map(i => ({
          itemId: i.itemId,
          description: i.description,
          hsnCode: i.hsnCode || '',
          qty: i.qty,
          unit: i.unit || '',
          rate: i.rate,
          taxPercent: i.taxPercent || 0,
          discountPercent: i.discountPercent || 0,
        })))
      })
  }, [editing, quote])

  const totals = useMemo(() => {
    let subtotal = 0, discountTotal = 0, totalGst = 0
    items.forEach(it => {
      const c = calcLine(it)
      subtotal += c.taxable
      discountTotal += c.discount
      totalGst += c.tax
    })
    return {
      subtotal: round(subtotal),
      discountTotal: round(discountTotal),
      totalGst: round(totalGst),
      grandTotal: round(subtotal + totalGst),
    }
  }, [items])

  function updateLine(idx, patch) {
    setItems(prev => prev.map((it, i) => i === idx ? { ...it, ...patch } : it))
  }
  function pickItem(idx, picked) {
    updateLine(idx, {
      itemId: picked.id,
      description: picked.name,
      hsnCode: picked.hsnCode || '',
      unit: picked.unit?.name || picked.unit || '',
      rate: picked.salePrice ?? 0,
      taxPercent: picked.taxRate ?? 0,
    })
  }
  function addLine() { setItems(prev => [...prev, blankItem()]) }
  function removeLine(idx) { setItems(prev => prev.length === 1 ? prev : prev.filter((_, i) => i !== idx)) }

  async function handleSave(e) {
    e.preventDefault()
    if (!client) { toast.error('Please pick a client'); return }
    if (items.length === 0 || items.every(i => !i.description.trim())) {
      toast.error('Add at least one line item')
      return
    }
    const cleaned = items
      .filter(i => i.description.trim())
      .map(i => ({
        itemId: i.itemId || null,
        description: i.description.trim(),
        hsnCode: i.hsnCode || null,
        qty: num(i.qty),
        unit: i.unit || null,
        rate: num(i.rate),
        taxPercent: num(i.taxPercent),
        discountPercent: num(i.discountPercent),
      }))

    setSaving(true)
    try {
      const url = editing ? `/api/net-price-quotes/${quote.id}` : '/api/net-price-quotes'
      const method = editing ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: client.id,
          validUntil: validUntil || null,
          notes: notes || null,
          items: cleaned,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Failed to save')
        return
      }
      toast.success(editing ? 'Quote updated' : `Quote ${data.quote.quoteNumber} created`)
      onSaved?.()
    } catch {
      toast.error('Network error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <BottomSheet
      open
      onClose={onClose}
      size="5xl"
      title={editing ? `Edit ${quote.quoteNumber || 'Quote'}` : 'Create Net Price Quote'}
      footer={(
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg bg-[var(--background)] px-4 py-2 text-sm font-medium text-[var(--gray-500)] hover:bg-[var(--gray-100)]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="btn btn-primary disabled:opacity-50"
          >
            {saving ? 'Saving…' : editing ? 'Update Quote' : 'Save Draft'}
          </button>
        </>
      )}
    >
      <div className="p-5 space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Client *</label>
            <ClientPicker value={client} onChange={setClient} />
            {client && (
              <p className="mt-1 text-xs text-[var(--gray-500)]">
                {client.clientShortCode}{client.state ? ` · ${client.state}` : ''}{client.gstin ? ` · GSTIN ${client.gstin}` : ''}
              </p>
            )}
          </div>
          <div>
            <label htmlFor={`${fieldId}-validUntil`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Valid Until</label>
            <input id={`${fieldId}-validUntil`}
              type="date"
              value={validUntil}
              onChange={e => setValidUntil(e.target.value)}
              className="form-input w-full"
            />
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <h4 className="text-sm font-semibold text-[var(--foreground)]">Line items</h4>
            <button type="button" onClick={addLine} className="inline-flex items-center gap-1 rounded-lg border border-[var(--card-border)] px-2.5 py-1 text-xs hover:bg-[var(--gray-100)]">
              <Plus size={13} /> Add row
            </button>
          </div>
          <div className="overflow-x-auto rounded-lg border border-[var(--card-border)]">
            <table className="w-full text-sm">
              <thead>
                <tr className="table-header text-left">
                  <th className="px-3 py-2 font-semibold" style={{ color: 'var(--gray-500)' }}>Description</th>
                  <th className="px-2 py-2 font-semibold" style={{ color: 'var(--gray-500)' }}>HSN</th>
                  <th className="px-2 py-2 text-right font-semibold" style={{ color: 'var(--gray-500)' }}>Qty</th>
                  <th className="px-2 py-2 font-semibold" style={{ color: 'var(--gray-500)' }}>Unit</th>
                  <th className="px-2 py-2 text-right font-semibold" style={{ color: 'var(--gray-500)' }}>Rate</th>
                  <th className="px-2 py-2 text-right font-semibold" style={{ color: 'var(--gray-500)' }}>Disc %</th>
                  <th className="px-2 py-2 text-right font-semibold" style={{ color: 'var(--gray-500)' }}>Tax %</th>
                  <th className="px-2 py-2 text-right font-semibold" style={{ color: 'var(--gray-500)' }}>Total</th>
                  <th className="px-2 py-2" />
                </tr>
              </thead>
              <tbody>
                {items.map((it, idx) => {
                  const c = calcLine(it)
                  return (
                    <tr key={idx} className="border-t border-[var(--card-border)]">
                      <td className="px-3 py-2 min-w-[200px]">
                        <ItemDescriptionCell
                          value={it.description}
                          onChange={v => updateLine(idx, { description: v, itemId: null })}
                          onPick={p => pickItem(idx, p)}
                        />
                      </td>
                      <td className="px-2 py-2">
                        <input
                          value={it.hsnCode}
                          onChange={e => updateLine(idx, { hsnCode: e.target.value })}
                          className="form-input w-24 text-sm"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <input
                          type="number"
                          step="0.01"
                          value={it.qty}
                          onChange={e => updateLine(idx, { qty: e.target.value })}
                          className="form-input w-20 text-right text-sm"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <input
                          value={it.unit}
                          onChange={e => updateLine(idx, { unit: e.target.value })}
                          className="form-input w-20 text-sm"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <input
                          type="number"
                          step="0.01"
                          value={it.rate}
                          onChange={e => updateLine(idx, { rate: e.target.value })}
                          className="form-input w-24 text-right text-sm"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <input
                          type="number"
                          step="0.01"
                          value={it.discountPercent}
                          onChange={e => updateLine(idx, { discountPercent: e.target.value })}
                          className="form-input w-20 text-right text-sm"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <input
                          type="number"
                          step="0.01"
                          value={it.taxPercent}
                          onChange={e => updateLine(idx, { taxPercent: e.target.value })}
                          className="form-input w-20 text-right text-sm"
                        />
                      </td>
                      <td className="px-2 py-2 text-right font-medium whitespace-nowrap">{c.total.toFixed(2)}</td>
                      <td className="px-2 py-2">
                        <button
                          type="button"
                          onClick={() => removeLine(idx)}
                          disabled={items.length === 1}
                          className="rounded p-1 text-red-600 hover:bg-red-50 disabled:opacity-30 dark:hover:bg-red-950"
                          title="Remove row"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={`${fieldId}-notes`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Notes</label>
            <textarea id={`${fieldId}-notes`}
              rows={4}
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Internal notes for this quote"
              className="form-input w-full"
            />
          </div>
          <div className="rounded-lg border border-[var(--card-border)] bg-[var(--background)] p-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[var(--gray-500)]">
                <span>Subtotal</span>
                <span>₹ {totals.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[var(--gray-500)]">
                <span>Discount</span>
                <span>− ₹ {totals.discountTotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[var(--gray-500)]">
                <span>Tax</span>
                <span>₹ {totals.totalGst.toFixed(2)}</span>
              </div>
              <div className="mt-2 flex justify-between border-t border-[var(--card-border)] pt-2 text-base font-semibold text-[var(--foreground)]">
                <span>Grand Total</span>
                <span>₹ {totals.grandTotal.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </BottomSheet>
  )
}
