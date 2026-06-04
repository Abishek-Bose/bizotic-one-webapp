'use client'

import { useState, useEffect, useId } from 'react'
import { X, RefreshCw } from 'lucide-react'
import { useToast } from '@/components/Toast'
import DateInput from '@/components/DateInput'
import { BILLING_FREQUENCIES, nextBillingDate } from '@/lib/billingFrequency'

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
    autoBillEnabled: false,
    autoBillFrequencies: [],
    autoBillDay: '',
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
        autoBillEnabled: !!item.autoBillEnabled,
        autoBillFrequencies: Array.isArray(item.autoBillFrequencies) ? item.autoBillFrequencies : [],
        autoBillDay: item.autoBillDay != null ? String(item.autoBillDay) : '',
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
        autoBillEnabled: !!form.autoBillEnabled,
        // Only persist frequencies/day while auto-billing is on, so toggling off
        // doesn't leave stale config behind.
        autoBillFrequencies: form.autoBillEnabled ? form.autoBillFrequencies : [],
        autoBillDay: form.autoBillEnabled && form.autoBillDay !== '' ? parseInt(form.autoBillDay, 10) : null,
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
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-none sm:rounded-xl border-0 sm:border border-(--card-border) bg-(--card-bg) shadow-xl mx-2 sm:mx-auto"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-(--card-border) px-4 sm:px-5 py-3.5">
          <h3 className="text-sm font-semibold text-foreground">
            {isEdit ? 'Edit Item' : 'Add New Item'}
          </h3>
          <button onClick={onClose} className="rounded p-1 text-(--gray-500) hover:text-foreground dark:hover:text-foreground">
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
          <div className="flex gap-1 rounded-lg bg-background p-1 w-fit">
            {['product', 'service'].map(t => (
              <button
                key={t}
                type="button"
                onClick={() => set('type', t)}
                className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
                  form.type === t
                    ? 'bg-white dark:bg-background text-foreground shadow-sm'
                    : 'text-(--gray-500) hover:text-foreground dark:hover:text-foreground'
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
              <label htmlFor={`${fieldId}-name`} className="block text-sm font-medium text-foreground mb-1.5">
                Item Name <span className="text-red-500">*</span>
              </label>
              <input
                id={`${fieldId}-name`}
                required
                value={form.name}
                onChange={e => set('name', e.target.value)}
                placeholder="Enter item name"
                className="w-full rounded-lg border border-(--card-border) bg-(--card-bg) px-3 py-2 text-sm text-foreground placeholder-(--gray-500) dark:placeholder-(--gray-500) outline-none focus:border-primary dark:focus:border-primary"
              />
            </div>

            {/* HSN / SAC Code */}
            <div>
              <label htmlFor={`${fieldId}-hsnCode`} className="block text-sm font-medium text-foreground mb-1.5">{form.type === 'service' ? 'SAC Code' : 'HSN Code'}</label>
              <input
                id={`${fieldId}-hsnCode`}
                value={form.hsnCode}
                onChange={e => set('hsnCode', e.target.value)}
                placeholder={form.type === 'service' ? 'e.g. 998314' : 'e.g. 8471'}
                className="w-full rounded-lg border border-(--card-border) bg-(--card-bg) px-3 py-2 text-sm text-foreground placeholder-(--gray-500) dark:placeholder-(--gray-500) outline-none focus:border-primary dark:focus:border-primary"
              />
            </div>

            {/* Unit */}
            <div>
              <label htmlFor={`${fieldId}-unitId`} className="block text-sm font-medium text-foreground mb-1.5">Unit</label>
              <select
                id={`${fieldId}-unitId`}
                value={form.unitId}
                onChange={e => set('unitId', e.target.value)}
                className="w-full rounded-lg border border-(--card-border) bg-(--card-bg) px-3 py-2 text-sm text-foreground outline-none focus:border-primary dark:focus:border-primary"
              >
                <option value="">Select Unit</option>
                {units.map(u => (
                  <option key={u.id} value={u.id}>{u.name} ({u.shortName})</option>
                ))}
              </select>
            </div>

            {/* Category */}
            <div>
              <label htmlFor={`${fieldId}-categoryId`} className="block text-sm font-medium text-foreground mb-1.5">Category</label>
              <select
                id={`${fieldId}-categoryId`}
                value={form.categoryId}
                onChange={e => set('categoryId', e.target.value)}
                className="w-full rounded-lg border border-(--card-border) bg-(--card-bg) px-3 py-2 text-sm text-foreground outline-none focus:border-primary dark:focus:border-primary"
              >
                <option value="">Select Category</option>
                {categories.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            {/* Item Code */}
            <div>
              <label htmlFor={`${fieldId}-itemCode`} className="block text-sm font-medium text-foreground mb-1.5">Item Code</label>
              <div className="flex gap-2">
                <input
                  id={`${fieldId}-itemCode`}
                  value={form.itemCode}
                  onChange={e => set('itemCode', e.target.value)}
                  placeholder="e.g. PRD-001"
                  className="flex-1 rounded-lg border border-(--card-border) bg-(--card-bg) px-3 py-2 text-sm text-foreground placeholder-(--gray-500) dark:placeholder-(--gray-500) outline-none focus:border-primary dark:focus:border-primary"
                />
                <button
                  type="button"
                  onClick={generateItemCode}
                  title="Auto-generate"
                  className="rounded-lg border border-(--card-border) bg-background px-2.5 text-(--gray-500) hover:bg-background dark:hover:bg-primary-light"
                >
                  <RefreshCw size={15} />
                </button>
              </div>
            </div>

            {/* Image URL */}
            <div>
              <label htmlFor={`${fieldId}-imageUrl`} className="block text-sm font-medium text-foreground mb-1.5">Image URL</label>
              <input
                id={`${fieldId}-imageUrl`}
                value={form.imageUrl}
                onChange={e => set('imageUrl', e.target.value)}
                placeholder="https://..."
                className="w-full rounded-lg border border-(--card-border) bg-(--card-bg) px-3 py-2 text-sm text-foreground placeholder-(--gray-500) dark:placeholder-(--gray-500) outline-none focus:border-primary dark:focus:border-primary"
              />
            </div>
          </div>

          {/* Sub-tabs: Pricing | Stock */}
          <div className="flex gap-1 rounded-lg bg-background p-1 w-fit">
            {['pricing', 'stock'].map(t => (
              <button
                key={t}
                type="button"
                onClick={() => setSubTab(t)}
                className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
                  subTab === t
                    ? 'bg-white dark:bg-background text-foreground shadow-sm'
                    : 'text-(--gray-500) hover:text-foreground dark:hover:text-foreground'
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
                <label htmlFor={`${fieldId}-salePrice`} className="block text-sm font-medium text-foreground mb-1.5">Sale Price</label>
                <input
                  id={`${fieldId}-salePrice`}
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.salePrice}
                  onChange={e => set('salePrice', e.target.value)}
                  className="w-full rounded-lg border border-(--card-border) bg-(--card-bg) px-3 py-2 text-sm text-foreground outline-none focus:border-primary dark:focus:border-primary"
                />
                <label className="flex items-center gap-2 mt-1.5">
                  <input
                    type="checkbox"
                    checked={form.salePriceWithTax}
                    onChange={e => set('salePriceWithTax', e.target.checked)}
                    className="rounded border-(--card-border) dark:border-(--card-border)"
                  />
                  <span className="text-xs text-(--gray-500)">Price includes tax</span>
                </label>
              </div>

              {/* Wholesale Price */}
              <div>
                <label htmlFor={`${fieldId}-wholesalePrice`} className="block text-sm font-medium text-foreground mb-1.5">Wholesale Price</label>
                <input
                  id={`${fieldId}-wholesalePrice`}
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.wholesalePrice}
                  onChange={e => set('wholesalePrice', e.target.value)}
                  placeholder="Optional"
                  className="w-full rounded-lg border border-(--card-border) bg-(--card-bg) px-3 py-2 text-sm text-foreground placeholder-(--gray-500) dark:placeholder-(--gray-500) outline-none focus:border-primary dark:focus:border-primary"
                />
              </div>

              {/* Purchase Price */}
              <div>
                <label htmlFor={`${fieldId}-purchasePrice`} className="block text-sm font-medium text-foreground mb-1.5">Purchase Price</label>
                <input
                  id={`${fieldId}-purchasePrice`}
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.purchasePrice}
                  onChange={e => set('purchasePrice', e.target.value)}
                  className="w-full rounded-lg border border-(--card-border) bg-(--card-bg) px-3 py-2 text-sm text-foreground outline-none focus:border-primary dark:focus:border-primary"
                />
                <label className="flex items-center gap-2 mt-1.5">
                  <input
                    type="checkbox"
                    checked={form.purchasePriceWithTax}
                    onChange={e => set('purchasePriceWithTax', e.target.checked)}
                    className="rounded border-(--card-border) dark:border-(--card-border)"
                  />
                  <span className="text-xs text-(--gray-500)">Price includes tax</span>
                </label>
              </div>

              {/* Tax Rate */}
              <div>
                <label htmlFor={`${fieldId}-taxRate`} className="block text-sm font-medium text-foreground mb-1.5">Tax Rate (%)</label>
                <select
                  id={`${fieldId}-taxRate`}
                  value={form.taxRate}
                  onChange={e => set('taxRate', e.target.value)}
                  className="w-full rounded-lg border border-(--card-border) bg-(--card-bg) px-3 py-2 text-sm text-foreground outline-none focus:border-primary dark:focus:border-primary"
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
                <label htmlFor={`${fieldId}-stockQty`} className="block text-sm font-medium text-foreground mb-1.5">Current Stock Qty</label>
                <input
                  id={`${fieldId}-stockQty`}
                  type="number"
                  step="0.01"
                  value={form.stockQty}
                  onChange={e => set('stockQty', e.target.value)}
                  className="w-full rounded-lg border border-(--card-border) bg-(--card-bg) px-3 py-2 text-sm text-foreground outline-none focus:border-primary dark:focus:border-primary"
                />
                <p className="mt-1 text-xs text-(--gray-500)">Use the Adjust button on detail page for manual changes after creation.</p>
              </div>

              {/* Stock Value */}
              <div>
                <label htmlFor={`${fieldId}-stockValue`} className="block text-sm font-medium text-foreground mb-1.5">Stock Value (₹)</label>
                <input
                  id={`${fieldId}-stockValue`}
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.stockValue}
                  onChange={e => set('stockValue', e.target.value)}
                  className="w-full rounded-lg border border-(--card-border) bg-(--card-bg) px-3 py-2 text-sm text-foreground outline-none focus:border-primary dark:focus:border-primary"
                />
                <p className="mt-1 text-xs text-(--gray-500)">Auto-calculated from Qty × Purchase Price.</p>
              </div>

              {/* Opening Stock */}
              <div>
                <label htmlFor={`${fieldId}-openingStock`} className="block text-sm font-medium text-foreground mb-1.5">Opening Stock</label>
                <input
                  id={`${fieldId}-openingStock`}
                  type="number"
                  step="0.01"
                  value={form.openingStock}
                  onChange={e => set('openingStock', e.target.value)}
                  placeholder="0"
                  className="w-full rounded-lg border border-(--card-border) bg-(--card-bg) px-3 py-2 text-sm text-foreground outline-none focus:border-primary dark:focus:border-primary"
                />
                <p className="mt-1 text-xs text-(--gray-500)">Stock you started with — for opening reports.</p>
              </div>

              {/* Opening Stock Date */}
              <div>
                <label htmlFor={`${fieldId}-openingStockDate`} className="block text-sm font-medium text-foreground mb-1.5">As of Date</label>
                <DateInput
                  id={`${fieldId}-openingStockDate`}
                  value={form.openingStockDate}
                  onChange={e => set('openingStockDate', e.target.value)}
                  className="w-full rounded-lg border border-(--card-border) bg-(--card-bg) px-3 py-2 text-sm text-foreground outline-none focus:border-primary dark:focus:border-primary"
                />
              </div>

              {/* Reorder Point */}
              <div>
                <label htmlFor={`${fieldId}-reorderPoint`} className="block text-sm font-medium text-foreground mb-1.5">Reorder Point</label>
                <input
                  id={`${fieldId}-reorderPoint`}
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.reorderPoint}
                  onChange={e => set('reorderPoint', e.target.value)}
                  placeholder="When stock falls below this, alert"
                  className="w-full rounded-lg border border-(--card-border) bg-(--card-bg) px-3 py-2 text-sm text-foreground outline-none focus:border-primary dark:focus:border-primary"
                />
                <p className="mt-1 text-xs text-(--gray-500)">Triggers a low-stock badge on the items list.</p>
              </div>

              {/* Min Stock Qty */}
              <div>
                <label htmlFor={`${fieldId}-minStockQty`} className="block text-sm font-medium text-foreground mb-1.5">Min Stock Qty</label>
                <input
                  id={`${fieldId}-minStockQty`}
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.minStockQty}
                  onChange={e => set('minStockQty', e.target.value)}
                  placeholder="Absolute minimum"
                  className="w-full rounded-lg border border-(--card-border) bg-(--card-bg) px-3 py-2 text-sm text-foreground outline-none focus:border-primary dark:focus:border-primary"
                />
              </div>
            </div>
          )}

          {/* Auto-billing — when this item is chosen as a task's service and
              the task is completed, generate the invoice and start a recurring
              schedule at the cadence the task creator picks. */}
          <div className="rounded-lg border border-(--card-border) bg-background p-4">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={form.autoBillEnabled}
                onChange={e => set('autoBillEnabled', e.target.checked)}
                className="h-4 w-4 rounded border-(--card-border)"
              />
              <span className="text-sm font-medium text-foreground">Enable auto-billing</span>
            </label>
            <p className="mt-1.5 ml-6.5 text-xs text-(--gray-500)">
              When a task using this item (as its service) is completed, the system auto-generates an invoice from this item&apos;s sale price + tax, then repeats it on the selected schedule.
            </p>

            {form.autoBillEnabled && (
              <div className="mt-3 ml-6.5">
                <p className="mb-2 text-xs font-medium text-foreground">Allowed billing frequencies</p>
                <div className="flex flex-wrap gap-x-5 gap-y-2">
                  {BILLING_FREQUENCIES.map(f => {
                    const checked = form.autoBillFrequencies.includes(f.value)
                    return (
                      <label key={f.value} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={e => set(
                            'autoBillFrequencies',
                            e.target.checked
                              ? [...form.autoBillFrequencies, f.value]
                              : form.autoBillFrequencies.filter(v => v !== f.value),
                          )}
                          className="h-4 w-4 rounded border-(--card-border)"
                        />
                        <span className="text-sm text-foreground">{f.label}</span>
                      </label>
                    )
                  })}
                </div>
                <p className="mt-2 text-xs text-(--gray-500)">
                  The task creator picks one of these as the recurring cadence for each client.
                </p>

                <div className="mt-4">
                  <label htmlFor="item-autobill-day" className="block text-xs font-medium text-foreground mb-1.5">Billing day of month</label>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-(--gray-500)">Bill on day</span>
                    <input
                      id="item-autobill-day"
                      type="number"
                      min="1"
                      max="28"
                      value={form.autoBillDay}
                      onChange={e => set('autoBillDay', e.target.value)}
                      placeholder="1"
                      className="w-20 rounded-lg border border-(--card-border) bg-(--card-bg) px-3 py-2 text-sm text-foreground outline-none focus:border-primary dark:focus:border-primary"
                    />
                    <span className="text-xs text-(--gray-500)">of each billing month</span>
                    {/* Live preview: next billing date per enabled cadence, computed from today. */}
                    {(() => {
                      const enabled = BILLING_FREQUENCIES.filter(f => form.autoBillFrequencies.includes(f.value))
                      if (!enabled.length) return null
                      const day = parseInt(form.autoBillDay, 10)
                      const fmt = d => d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
                      const today = new Date()
                      return (
                        <span className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs text-(--gray-500)">→</span>
                          {enabled.map(f => (
                            <span key={f.value} className="rounded bg-primary-light px-1.5 py-0.5 text-xs font-medium text-primary" title={`Next ${f.label.toLowerCase()} bill (example from today)`}>
                              {f.label}: {fmt(nextBillingDate(today, f.value, day))}
                            </span>
                          ))}
                        </span>
                      )
                    })()}
                  </div>
                  <p className="mt-1.5 text-xs text-(--gray-500)">
                    e.g. 1 = the 1st of every month (or the 1st of each quarter/half-year/year). Dates above are examples from today; the real schedule starts when a task completes. Leave blank to bill on the task-completion day. 1–28.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Footer Buttons */}
          <div className="flex justify-end gap-2 pt-4 border-t border-(--card-border)">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-background px-4 py-2 text-sm font-medium text-(--gray-500) hover:bg-(--gray-100) dark:hover:bg-primary-light"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-50"
            >
              {saving ? 'Saving...' : isEdit ? 'Update Item' : 'Create Item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
