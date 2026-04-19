'use client'

import { useState, useEffect, useRef } from 'react'
import { Plus, Trash2, Search } from 'lucide-react'
import { calcItemTax } from '@/lib/gst'

const TAX_RATES = [0, 5, 12, 18, 28]

const emptyRow = () => ({
  key: Date.now() + Math.random(),
  itemId: null,
  description: '',
  hsnCode: '',
  qty: 1,
  unit: '',
  rate: 0,
  priceWithTax: false,
  discountPercent: 0,
  discountAmount: 0,
  taxPercent: 0,
})

export default function LineItemsEditor({ items = [], onChange, gstType = 'CGST_SGST', units = [] }) {
  const [rows, setRows] = useState(() => items.length > 0
    ? items.map(i => ({ ...emptyRow(), ...i, key: i.key || Date.now() + Math.random() }))
    : [emptyRow()]
  )
  const [searchIdx, setSearchIdx] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [searching, setSearching] = useState(false)
  const searchRef = useRef(null)

  useEffect(() => {
    const calculated = rows.map(row => {
      const tax = calcItemTax({
        rate: parseFloat(row.rate) || 0,
        qty: parseFloat(row.qty) || 0,
        taxPercent: parseFloat(row.taxPercent) || 0,
        priceWithTax: row.priceWithTax,
        discountPercent: parseFloat(row.discountPercent) || 0,
        discountAmount: parseFloat(row.discountAmount) || 0,
        gstType,
      })
      return { ...row, ...tax }
    })
    onChange(calculated)
  }, [rows, gstType])

  // Close search dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchIdx(null)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const updateRow = (idx, field, value) => {
    setRows(prev => prev.map((r, i) => i === idx ? { ...r, [field]: value } : r))
  }

  const addRow = () => setRows(prev => [...prev, emptyRow()])

  const removeRow = (idx) => {
    if (rows.length === 1) return
    setRows(prev => prev.filter((_, i) => i !== idx))
  }

  const searchItems = async (term) => {
    setSearchTerm(term)
    if (term.length < 2) {
      setSearchResults([])
      return
    }
    setSearching(true)
    try {
      const res = await fetch(`/api/items?search=${encodeURIComponent(term)}&limit=8`)
      const data = await res.json()
      setSearchResults(data.items || [])
    } catch {
      setSearchResults([])
    } finally {
      setSearching(false)
    }
  }

  const selectItem = (idx, item) => {
    setRows(prev => prev.map((r, i) => i === idx ? {
      ...r,
      itemId: item.id,
      description: item.name,
      hsnCode: item.hsnCode || '',
      rate: item.salePrice || 0,
      priceWithTax: item.salePriceWithTax || false,
      taxPercent: item.taxRate || 0,
      unit: item.unit?.shortName || '',
    } : r))
    setSearchIdx(null)
    setSearchTerm('')
    setSearchResults([])
  }

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="hidden lg:grid grid-cols-[36px_1fr_90px_60px_70px_95px_70px_70px_90px_36px] gap-2 px-2 text-xs font-medium text-[var(--gray-500)] uppercase tracking-wider">
        <span>#</span>
        <span>Item</span>
        <span>HSN</span>
        <span>Qty</span>
        <span>Unit</span>
        <span>Price/Unit</span>
        <span>Disc %</span>
        <span>Tax %</span>
        <span>Total</span>
        <span></span>
      </div>

      {/* Rows */}
      {rows.map((row, idx) => {
        const tax = calcItemTax({
          rate: parseFloat(row.rate) || 0,
          qty: parseFloat(row.qty) || 0,
          taxPercent: parseFloat(row.taxPercent) || 0,
          priceWithTax: row.priceWithTax,
          discountPercent: parseFloat(row.discountPercent) || 0,
          discountAmount: parseFloat(row.discountAmount) || 0,
          gstType,
        })

        return (
          <div key={row.key} className="grid grid-cols-1 lg:grid-cols-[36px_1fr_90px_60px_70px_95px_70px_70px_90px_36px] gap-2 items-start rounded-lg border border-[var(--card-border)] p-3 lg:p-2 lg:border-0">
            {/* # */}
            <span className="hidden lg:flex items-center text-sm text-[var(--gray-500)] pt-2">{idx + 1}</span>

            {/* Item search */}
            <div className="relative" ref={searchIdx === idx ? searchRef : null}>
              <div className="relative">
                <input
                  value={searchIdx === idx ? searchTerm : row.description}
                  onChange={e => {
                    if (searchIdx !== idx) setSearchIdx(idx)
                    searchItems(e.target.value)
                    updateRow(idx, 'description', e.target.value)
                  }}
                  onFocus={() => setSearchIdx(idx)}
                  placeholder="Search item or type name"
                  className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] pl-8 pr-3 py-2 text-sm text-[var(--foreground)] placeholder-[var(--gray-500)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
                />
                <Search size={14} className="absolute left-2.5 top-2.5 text-[var(--gray-500)]" />
              </div>

              {searchIdx === idx && searchResults.length > 0 && (
                <div className="absolute z-20 top-full mt-1 w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] shadow-lg max-h-48 overflow-y-auto">
                  {searchResults.map(item => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectItem(idx, item)}
                      className="w-full text-left px-3 py-2 text-sm hover:bg-[var(--primary-light)] flex justify-between"
                    >
                      <span className="text-[var(--foreground)]">{item.name}</span>
                      <span className="text-[var(--gray-500)] text-xs">{item.hsnCode || ''} | Rs.{item.salePrice}</span>
                    </button>
                  ))}
                </div>
              )}
              {searchIdx === idx && searching && (
                <div className="absolute z-20 top-full mt-1 w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] shadow-lg p-3 text-sm text-[var(--gray-500)]">
                  Searching...
                </div>
              )}
            </div>

            {/* HSN */}
            <input
              value={row.hsnCode}
              onChange={e => updateRow(idx, 'hsnCode', e.target.value)}
              placeholder="HSN"
              className="rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
            />

            {/* Qty */}
            <input
              type="number"
              min="0"
              step="0.01"
              value={row.qty}
              onChange={e => updateRow(idx, 'qty', e.target.value)}
              className="rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
            />

            {/* Unit */}
            <select
              value={row.unit}
              onChange={e => updateRow(idx, 'unit', e.target.value)}
              className="rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-2 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
            >
              <option value="">-</option>
              {units.map(u => (
                <option key={u.id || u.shortName} value={u.shortName}>{u.shortName}</option>
              ))}
            </select>

            {/* Price/Unit */}
            <div>
              <input
                type="number"
                min="0"
                step="0.01"
                value={row.rate}
                onChange={e => updateRow(idx, 'rate', e.target.value)}
                className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
              />
              <label className="flex items-center gap-1 mt-1">
                <input
                  type="checkbox"
                  checked={row.priceWithTax}
                  onChange={e => updateRow(idx, 'priceWithTax', e.target.checked)}
                  className="rounded border-[var(--card-border)] dark:border-[var(--card-border)] h-3 w-3"
                />
                <span className="text-[10px] text-[var(--gray-500)]">With Tax</span>
              </label>
            </div>

            {/* Discount % */}
            <input
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={row.discountPercent}
              onChange={e => updateRow(idx, 'discountPercent', e.target.value)}
              placeholder="0"
              className="rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-2 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
            />

            {/* Tax % */}
            <select
              value={row.taxPercent}
              onChange={e => updateRow(idx, 'taxPercent', e.target.value)}
              className="rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-2 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
            >
              {TAX_RATES.map(r => (
                <option key={r} value={r}>{r}%</option>
              ))}
            </select>

            {/* Total */}
            <span className="flex items-center text-sm font-medium text-[var(--foreground)] pt-2">
              Rs.{tax.total.toFixed(2)}
            </span>

            {/* Remove */}
            <button
              type="button"
              onClick={() => removeRow(idx)}
              disabled={rows.length === 1}
              className="flex items-center justify-center pt-2 text-[var(--gray-500)] hover:text-red-500 disabled:opacity-30 disabled:hover:text-[var(--gray-500)]"
            >
              <Trash2 size={16} />
            </button>
          </div>
        )
      })}

      {/* Add Row */}
      <button
        type="button"
        onClick={addRow}
        className="flex items-center gap-2 rounded-lg border border-dashed border-[var(--card-border)] px-4 py-2.5 text-sm text-[var(--gray-500)] hover:border-[var(--primary)] dark:hover:border-[var(--card-border)] hover:text-[var(--foreground)] dark:hover:text-[var(--foreground)] transition-colors w-full justify-center"
      >
        <Plus size={16} />
        ADD ROW
      </button>
    </div>
  )
}
