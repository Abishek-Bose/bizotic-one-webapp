'use client'

import { useState, useEffect, useId } from 'react'
import { X, RefreshCw } from 'lucide-react'
import { useToast } from '@/components/Toast'
import DateInput from '@/components/DateInput'

const TAX_RATES = [0, 5, 12, 18, 28]

export default function AddItemForm({ item, categories, units, onClose, onSaved }) {
  const toast = useToast()
  const isEdit = !!item
  const fieldId = useId()

  const [form, setForm] = useState({
    name: '',
    type: 'product',
    hsnCode: '',
    unitId: '',
    categoryId: '',
    itemCode: '',
    imageUrl: '',
    salePrice: 0,
    salePriceWithTax: false,
    wholesalePrice: '',
    purchasePrice: 0,
    purchasePriceWithTax: false,
    taxRate: 0,
    stockQty: 0,
    stockValue: 0,
    openingStock: 0,
    openingStockDate: '',
    reorderPoint: '',
    minStockQty: '',
  })
  const [subTab, setSubTab] = useState('pricing')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [onClose])

  useEffect(() => {
    if (item) {
      setForm({
        name: item.name || '',
        type: item.type || 'product',
        hsnCode: item.hsnCode || '',
        unitId: item.unitId || '',
        categoryId: item.categoryId || '',
        itemCode: item.itemCode || '',
        imageUrl: item.imageUrl || '',
        salePrice: item.salePrice || 0,
        salePriceWithTax: item.salePriceWithTax || false,
        wholesalePrice: item.wholesalePrice != null ? item.wholesalePrice : '',
        purchasePrice: item.purchasePrice || 0,
        purchasePriceWithTax: item.purchasePriceWithTax || false,
        taxRate: item.taxRate || 0,
        stockQty: item.stockQty || 0,
        stockValue: item.stockValue || 0,
        openingStock: item.openingStock || 0,
        openingStockDate: item.openingStockDate ? new Date(item.openingStockDate).toISOString().slice(0, 10) : '',
        reorderPoint: item.reorderPoint != null ? item.reorderPoint : '',
        minStockQty: item.minStockQty != null ? item.minStockQty : '',
      })
    }
  }, [item])

  const set = (field, value) => setForm(prev => {
    const next = { ...prev, [field]: value }
    // Auto-compute stock value when qty or purchase price changes
    if (field === 'stockQty' || field === 'purchasePrice') {
      const qty = field === 'stockQty' ? value : prev.stockQty
      const price = field === 'purchasePrice' ? value : prev.purchasePrice
      next.stockValue = parseFloat(qty || 0) * parseFloat(price || 0)
    }
    return next
  })

  const generateItemCode = () => {
    const prefix = form.type === 'product' ? 'PRD' : 'SRV'
    const rand = Math.random().toString(36).substring(2, 8).toUpperCase()
    set('itemCode', `${prefix}-${rand}`)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSaving(true)

    try {
      const body = {
        ...form,
        salePrice: parseFloat(form.salePrice) || 0,
        wholesalePrice: form.wholesalePrice !== '' ? parseFloat(form.wholesalePrice) : null,
        purchasePrice: parseFloat(form.purchasePrice) || 0,
        taxRate: parseFloat(form.taxRate) || 0,
        stockQty: parseFloat(form.stockQty) || 0,
        stockValue: parseFloat(form.stockValue) || 0,
        openingStock: parseFloat(form.openingStock) || 0,
        openingStockDate: form.openingStockDate ? new Date(form.openingStockDate).toISOString() : null,
        reorderPoint: form.reorderPoint !== '' ? parseFloat(form.reorderPoint) : null,
        minStockQty: form.minStockQty !== '' ? parseFloat(form.minStockQty) : null,
        unitId: form.unitId || null,
        categoryId: form.categoryId || null,
        itemCode: form.itemCode.trim() || null,
        hsnCode: form.hsnCode.trim() || null,
        imageUrl: form.imageUrl.trim() || null,
      }

      const url = isEdit ? `/api/items/${item.id}` : '/api/items'
      const res = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Failed to save item')
        return
      }

      toast.success(isEdit ? 'Item updated' : 'Item created')
      onSaved(data.item)
    } catch {
      setError('Network error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-none sm:rounded-xl border-0 sm:border border-[var(--card-border)] bg-[var(--card-bg)] shadow-xl mx-2 sm:mx-auto"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--card-border)] px-4 sm:px-5 py-3.5">
          <h3 className="text-sm font-semibold text-[var(--foreground)]">
            {isEdit ? 'Edit Item' : 'Add New Item'}
          </h3>
          <button onClick={onClose} className="rounded p-1 text-[var(--gray-500)] hover:text-[var(--foreground)] dark:hover:text-[var(--foreground)]">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4 sm:space-y-5">
          {error && (
            <div className="rounded-lg bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 px-4 py-3 text-sm text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          {/* Product / Service Toggle */}
          <div className="flex gap-1 rounded-lg bg-[var(--background)] p-1 w-fit">
            {['product', 'service'].map(t => (
              <button
                key={t}
                type="button"
                onClick={() => set('type', t)}
                className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
                  form.type === t
                    ? 'bg-white dark:bg-[var(--background)] text-[var(--foreground)] shadow-sm'
                    : 'text-[var(--gray-500)] hover:text-[var(--foreground)] dark:hover:text-[var(--foreground)]'
                }`}
              >
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>

          {/* Fields Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Item Name */}
            <div>
              <label htmlFor={`${fieldId}-name`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                Item Name <span className="text-red-500">*</span>
              </label>
              <input
                id={`${fieldId}-name`}
                required
                value={form.name}
                onChange={e => set('name', e.target.value)}
                placeholder="Enter item name"
                className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] placeholder-[var(--gray-500)] dark:placeholder-[var(--gray-500)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
              />
            </div>

            {/* HSN / SAC Code */}
            <div>
              <label htmlFor={`${fieldId}-hsnCode`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">{form.type === 'service' ? 'SAC Code' : 'HSN Code'}</label>
              <input
                id={`${fieldId}-hsnCode`}
                value={form.hsnCode}
                onChange={e => set('hsnCode', e.target.value)}
                placeholder={form.type === 'service' ? 'e.g. 998314' : 'e.g. 8471'}
                className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] placeholder-[var(--gray-500)] dark:placeholder-[var(--gray-500)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
              />
            </div>

            {/* Unit */}
            <div>
              <label htmlFor={`${fieldId}-unitId`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Unit</label>
              <select
                id={`${fieldId}-unitId`}
                value={form.unitId}
                onChange={e => set('unitId', e.target.value)}
                className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
              >
                <option value="">Select Unit</option>
                {units.map(u => (
                  <option key={u.id} value={u.id}>{u.name} ({u.shortName})</option>
                ))}
              </select>
            </div>

            {/* Category */}
            <div>
              <label htmlFor={`${fieldId}-categoryId`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Category</label>
              <select
                id={`${fieldId}-categoryId`}
                value={form.categoryId}
                onChange={e => set('categoryId', e.target.value)}
                className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
              >
                <option value="">Select Category</option>
                {categories.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            {/* Item Code */}
            <div>
              <label htmlFor={`${fieldId}-itemCode`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Item Code</label>
              <div className="flex gap-2">
                <input
                  id={`${fieldId}-itemCode`}
                  value={form.itemCode}
                  onChange={e => set('itemCode', e.target.value)}
                  placeholder="e.g. PRD-001"
                  className="flex-1 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] placeholder-[var(--gray-500)] dark:placeholder-[var(--gray-500)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
                />
                <button
                  type="button"
                  onClick={generateItemCode}
                  title="Auto-generate"
                  className="rounded-lg border border-[var(--card-border)] bg-[var(--background)] px-2.5 text-[var(--gray-500)] hover:bg-[var(--background)] dark:hover:bg-[var(--primary-light)]"
                >
                  <RefreshCw size={15} />
                </button>
              </div>
            </div>

            {/* Image URL */}
            <div>
              <label htmlFor={`${fieldId}-imageUrl`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Image URL</label>
              <input
                id={`${fieldId}-imageUrl`}
                value={form.imageUrl}
                onChange={e => set('imageUrl', e.target.value)}
                placeholder="https://..."
                className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] placeholder-[var(--gray-500)] dark:placeholder-[var(--gray-500)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
              />
            </div>
          </div>

          {/* Sub-tabs: Pricing | Stock */}
          <div className="flex gap-1 rounded-lg bg-[var(--background)] p-1 w-fit">
            {['pricing', 'stock'].map(t => (
              <button
                key={t}
                type="button"
                onClick={() => setSubTab(t)}
                className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
                  subTab === t
                    ? 'bg-white dark:bg-[var(--background)] text-[var(--foreground)] shadow-sm'
                    : 'text-[var(--gray-500)] hover:text-[var(--foreground)] dark:hover:text-[var(--foreground)]'
                }`}
              >
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>

          {subTab === 'pricing' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Sale Price */}
              <div>
                <label htmlFor={`${fieldId}-salePrice`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Sale Price</label>
                <input
                  id={`${fieldId}-salePrice`}
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.salePrice}
                  onChange={e => set('salePrice', e.target.value)}
                  className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
                />
                <label className="flex items-center gap-2 mt-1.5">
                  <input
                    type="checkbox"
                    checked={form.salePriceWithTax}
                    onChange={e => set('salePriceWithTax', e.target.checked)}
                    className="rounded border-[var(--card-border)] dark:border-[var(--card-border)]"
                  />
                  <span className="text-xs text-[var(--gray-500)]">Price includes tax</span>
                </label>
              </div>

              {/* Wholesale Price */}
              <div>
                <label htmlFor={`${fieldId}-wholesalePrice`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Wholesale Price</label>
                <input
                  id={`${fieldId}-wholesalePrice`}
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.wholesalePrice}
                  onChange={e => set('wholesalePrice', e.target.value)}
                  placeholder="Optional"
                  className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] placeholder-[var(--gray-500)] dark:placeholder-[var(--gray-500)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
                />
              </div>

              {/* Purchase Price */}
              <div>
                <label htmlFor={`${fieldId}-purchasePrice`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Purchase Price</label>
                <input
                  id={`${fieldId}-purchasePrice`}
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.purchasePrice}
                  onChange={e => set('purchasePrice', e.target.value)}
                  className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
                />
                <label className="flex items-center gap-2 mt-1.5">
                  <input
                    type="checkbox"
                    checked={form.purchasePriceWithTax}
                    onChange={e => set('purchasePriceWithTax', e.target.checked)}
                    className="rounded border-[var(--card-border)] dark:border-[var(--card-border)]"
                  />
                  <span className="text-xs text-[var(--gray-500)]">Price includes tax</span>
                </label>
              </div>

              {/* Tax Rate */}
              <div>
                <label htmlFor={`${fieldId}-taxRate`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Tax Rate (%)</label>
                <select
                  id={`${fieldId}-taxRate`}
                  value={form.taxRate}
                  onChange={e => set('taxRate', e.target.value)}
                  className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
                >
                  {TAX_RATES.map(r => (
                    <option key={r} value={r}>{r}%</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {subTab === 'stock' && form.type === 'service' && (
            <p className="text-sm py-4 text-center" style={{ color: 'var(--gray-500)' }}>
              Services don&apos;t track stock. Switch to Product to manage inventory.
            </p>
          )}

          {subTab === 'stock' && form.type !== 'service' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Stock Qty */}
              <div>
                <label htmlFor={`${fieldId}-stockQty`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Current Stock Qty</label>
                <input
                  id={`${fieldId}-stockQty`}
                  type="number"
                  step="0.01"
                  value={form.stockQty}
                  onChange={e => set('stockQty', e.target.value)}
                  className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
                />
                <p className="mt-1 text-xs text-[var(--gray-500)]">Use the Adjust button on detail page for manual changes after creation.</p>
              </div>

              {/* Stock Value */}
              <div>
                <label htmlFor={`${fieldId}-stockValue`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Stock Value (₹)</label>
                <input
                  id={`${fieldId}-stockValue`}
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.stockValue}
                  onChange={e => set('stockValue', e.target.value)}
                  className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
                />
                <p className="mt-1 text-xs text-[var(--gray-500)]">Auto-calculated from Qty × Purchase Price.</p>
              </div>

              {/* Opening Stock */}
              <div>
                <label htmlFor={`${fieldId}-openingStock`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Opening Stock</label>
                <input
                  id={`${fieldId}-openingStock`}
                  type="number"
                  step="0.01"
                  value={form.openingStock}
                  onChange={e => set('openingStock', e.target.value)}
                  placeholder="0"
                  className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
                />
                <p className="mt-1 text-xs text-[var(--gray-500)]">Stock you started with — for opening reports.</p>
              </div>

              {/* Opening Stock Date */}
              <div>
                <label htmlFor={`${fieldId}-openingStockDate`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">As of Date</label>
                <DateInput
                  id={`${fieldId}-openingStockDate`}
                  value={form.openingStockDate}
                  onChange={e => set('openingStockDate', e.target.value)}
                  className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
                />
              </div>

              {/* Reorder Point */}
              <div>
                <label htmlFor={`${fieldId}-reorderPoint`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Reorder Point</label>
                <input
                  id={`${fieldId}-reorderPoint`}
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.reorderPoint}
                  onChange={e => set('reorderPoint', e.target.value)}
                  placeholder="When stock falls below this, alert"
                  className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
                />
                <p className="mt-1 text-xs text-[var(--gray-500)]">Triggers a low-stock badge on the items list.</p>
              </div>

              {/* Min Stock Qty */}
              <div>
                <label htmlFor={`${fieldId}-minStockQty`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Min Stock Qty</label>
                <input
                  id={`${fieldId}-minStockQty`}
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.minStockQty}
                  onChange={e => set('minStockQty', e.target.value)}
                  placeholder="Absolute minimum"
                  className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
                />
              </div>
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
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--primary-hover)] disabled:opacity-50"
            >
              {saving ? 'Saving...' : isEdit ? 'Update Item' : 'Create Item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
