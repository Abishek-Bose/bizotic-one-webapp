'use client'

import { useState, useEffect, useId } from 'react'
import { Plus, Pencil, Trash2, Search, Package, Box, SlidersHorizontal } from 'lucide-react'
import { SkeletonTable } from '@/components/Skeleton'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'
import ExportButton from '@/components/ExportButton'
import AddItemForm from '@/components/billing/AddItemForm'
import StockAdjustModal from '@/components/billing/StockAdjustModal'
import ExcelImportExport from '@/components/ExcelImportExport'

const TABS = ['PRODUCTS', 'SERVICES', 'CATEGORIES', 'UNITS']

const EXPORT_COLUMNS = [
  { label: 'Name', accessor: i => i.name },
  { label: 'Type', accessor: i => i.type },
  { label: 'HSN', accessor: i => i.hsnCode || '' },
  { label: 'Sale Price', accessor: i => i.salePrice || 0 },
  { label: 'Purchase Price', accessor: i => i.purchasePrice || 0 },
  { label: 'Stock Qty', accessor: i => i.stockQty || 0 },
  { label: 'Stock Value', accessor: i => i.stockValue || 0 },
]

export default function AdminItemsPage() {
  const [tab, setTab] = useState('PRODUCTS')
  const fieldId = useId()
  const toast = useToast()

  // Items state
  const [items, setItems] = useState([])
  const [selectedItem, setSelectedItem] = useState(null)
  const [itemSearch, setItemSearch] = useState('')
  const [itemPage, setItemPage] = useState(1)
  const [itemTotalPages, setItemTotalPages] = useState(1)
  const [itemsLoading, setItemsLoading] = useState(true)
  const [showItemForm, setShowItemForm] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [showStockAdjust, setShowStockAdjust] = useState(false)
  const [itemTimeline, setItemTimeline] = useState([])
  const [timelineLoading, setTimelineLoading] = useState(false)

  // Categories state
  const [categories, setCategories] = useState([])
  const [catLoading, setCatLoading] = useState(true)
  const [catForm, setCatForm] = useState({ name: '' })
  const [editingCat, setEditingCat] = useState(null)
  const [catError, setCatError] = useState('')

  // Units state
  const [units, setUnits] = useState([])
  const [unitLoading, setUnitLoading] = useState(true)
  const [unitForm, setUnitForm] = useState({ name: '', shortName: '' })
  const [editingUnit, setEditingUnit] = useState(null)
  const [unitError, setUnitError] = useState('')

  // ─── Fetch Functions ──────────────────────────────────────

  // After an Excel import, jump to the tab that actually received the rows.
  // Items are split across PRODUCTS / SERVICES tabs; importing services while
  // viewing PRODUCTS otherwise looks like "X created but nothing showing".
  function handleItemsImported(result) {
    const byType = result?.byType || {}
    const activeType = tab === 'PRODUCTS' ? 'product' : 'service'
    const totalImported = (byType.product || 0) + (byType.service || 0)
    // Only redirect if the current tab got nothing but the other tab did.
    if (totalImported > 0 && (byType[activeType] || 0) === 0) {
      const target = (byType.service || 0) > (byType.product || 0) ? 'SERVICES' : 'PRODUCTS'
      if (target !== tab) {
        setTab(target) // tab change triggers fetchItems via the [tab] effect
        return
      }
    }
    fetchItems()
  }

  async function fetchItems() {
    setItemsLoading(true)
    const type = tab === 'PRODUCTS' ? 'product' : 'service'
    const params = new URLSearchParams()
    params.set('type', type)
    if (itemSearch) params.set('search', itemSearch)
    params.set('page', String(itemPage))
    params.set('limit', '20')
    const res = await fetch(`/api/items?${params}`)
    const data = await res.json()
    setItems(data.items || [])
    setItemTotalPages(data.totalPages || 1)
    setItemsLoading(false)
  }

  async function fetchItemDetail(id) {
    const res = await fetch(`/api/items/${id}`)
    const data = await res.json()
    if (res.ok) setSelectedItem(data.item)
  }

  async function fetchCategories() {
    setCatLoading(true)
    const res = await fetch('/api/items/categories')
    const data = await res.json()
    setCategories(data.categories || [])
    setCatLoading(false)
  }

  async function fetchUnits() {
    setUnitLoading(true)
    const res = await fetch('/api/items/units')
    const data = await res.json()
    setUnits(data.units || [])
    setUnitLoading(false)
  }

  useEffect(() => {
    fetchCategories()
    fetchUnits()
  }, [])

  useEffect(() => {
    if (tab === 'PRODUCTS' || tab === 'SERVICES') {
      setSelectedItem(null)
      fetchItems()
    }
  }, [tab, itemSearch, itemPage])

  useEffect(() => { setItemPage(1) }, [itemSearch, tab])

  // ─── Item Handlers ────────────────────────────────────────
  function handleSelectItem(item) {
    fetchItemDetail(item.id)
    fetchItemTimeline(item.id)
  }

  async function fetchItemTimeline(id) {
    setTimelineLoading(true)
    try {
      const res = await fetch(`/api/items/${id}/transactions`)
      const data = await res.json()
      setItemTimeline(data.events || [])
    } catch {
      setItemTimeline([])
    }
    setTimelineLoading(false)
  }

  function handleAddItem() {
    setEditingItem(null)
    setShowItemForm(true)
  }

  function handleEditItem() {
    setEditingItem(selectedItem)
    setShowItemForm(true)
  }

  function handleItemSaved() {
    setShowItemForm(false)
    setEditingItem(null)
    setSelectedItem(null)
    fetchItems()
  }

  async function handleDeleteItem() {
    if (!selectedItem) return
    if (!confirm(`Delete "${selectedItem.name}"?`)) return
    const res = await fetch(`/api/items/${selectedItem.id}`, { method: 'DELETE' })
    const data = await res.json()
    if (!res.ok) {
      toast.error(data.error || 'Failed to delete item')
      return
    }
    toast.success('Item deleted')
    setSelectedItem(null)
    fetchItems()
  }

  // ─── Category Handlers ────────────────────────────────────
  function resetCatForm() {
    setCatForm({ name: '' })
    setEditingCat(null)
    setCatError('')
  }

  async function handleCatSubmit(e) {
    e.preventDefault()
    setCatError('')
    const url = editingCat ? `/api/items/categories/${editingCat.id}` : '/api/items/categories'
    const method = editingCat ? 'PUT' : 'POST'
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(catForm),
    })
    const data = await res.json()
    if (!res.ok) {
      setCatError(data.error || 'Failed to save category')
      return
    }
    toast.success(editingCat ? 'Category updated' : 'Category created')
    resetCatForm()
    fetchCategories()
  }

  async function handleDeleteCat(cat) {
    if (!confirm(`Delete category "${cat.name}"?`)) return
    const res = await fetch(`/api/items/categories/${cat.id}`, { method: 'DELETE' })
    const data = await res.json()
    if (!res.ok) {
      toast.error(data.error || 'Failed to delete category')
      return
    }
    toast.success('Category deleted')
    fetchCategories()
  }

  // ─── Unit Handlers ────────────────────────────────────────
  function resetUnitForm() {
    setUnitForm({ name: '', shortName: '' })
    setEditingUnit(null)
    setUnitError('')
  }

  async function handleUnitSubmit(e) {
    e.preventDefault()
    setUnitError('')
    const url = editingUnit ? `/api/items/units/${editingUnit.id}` : '/api/items/units'
    const method = editingUnit ? 'PUT' : 'POST'
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(unitForm),
    })
    const data = await res.json()
    if (!res.ok) {
      setUnitError(data.error || 'Failed to save unit')
      return
    }
    toast.success(editingUnit ? 'Unit updated' : 'Unit created')
    resetUnitForm()
    fetchUnits()
  }

  async function handleDeleteUnit(unit) {
    if (!confirm(`Delete unit "${unit.name}"?`)) return
    const res = await fetch(`/api/items/units/${unit.id}`, { method: 'DELETE' })
    const data = await res.json()
    if (!res.ok) {
      toast.error(data.error || 'Failed to delete unit')
      return
    }
    toast.success('Unit deleted')
    fetchUnits()
  }

  // ─── Render ───────────────────────────────────────────────
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold"  style={{ color: 'var(--foreground)' }}>Items</h1>
      </div>

      {/* Tab Bar */}
      <div className="flex flex-wrap gap-2">
        {TABS.map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
              tab === t
                ? 'bg-[var(--primary)] text-white'
                : 'bg-[var(--card-bg)] text-[var(--menu-text)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)] border border-[var(--card-border)]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Products / Services Tabs */}
      {(tab === 'PRODUCTS' || tab === 'SERVICES') && (
        <>
          {/* Search + Actions Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative w-full sm:w-auto">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--gray-500)]" />
              <input
                placeholder="Search name, code, HSN..."
                value={itemSearch}
                onChange={e => setItemSearch(e.target.value)}
                className="form-input pl-9 pr-3 text-sm outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)] w-full sm:w-56"
              />
            </div>
            <div className="flex items-center gap-3">
              <ExcelImportExport
                importUrl="/api/items/import"
                label="Items"
                onImported={handleItemsImported}
              />
              <ExportButton
                columns={EXPORT_COLUMNS}
                rows={items}
                filename={`items-${tab.toLowerCase()}`}
                title={`${tab} Report`}
                excelUrl="/api/items/export"
              />
              <button
                onClick={handleAddItem}
                className="flex items-center gap-2 btn btn-primary"
              >
                <Plus size={16} /> Add Item
              </button>
            </div>
          </div>

          {/* Master-Detail Layout */}
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Left Panel — Item List */}
            <div className="w-full lg:w-80 flex-shrink-0 card overflow-hidden">
              {itemsLoading ? (
                <div className="p-4 space-y-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="h-12 rounded-lg bg-[var(--background)] animate-pulse" />
                  ))}
                </div>
              ) : items.length === 0 ? (
                <div className="p-8 text-center text-sm text-[var(--gray-500)]">
                  No {tab.toLowerCase()} found
                </div>
              ) : (
                <div className="divide-y divide-zinc-100 dark:divide-zinc-800 max-h-[60vh] overflow-y-auto">
                  {items.map(item => {
                    const lowStock = item.reorderPoint != null && item.stockQty <= item.reorderPoint
                    const negativeStock = item.stockQty < 0
                    return (
                      <button
                        key={item.id}
                        onClick={() => handleSelectItem(item)}
                        className={`w-full text-left px-4 py-3 transition-colors ${
                          selectedItem?.id === item.id
                            ? 'bg-[var(--background)]'
                            : 'hover:bg-[var(--table-row-hover)]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-medium text-[var(--foreground)] truncate">{item.name}</p>
                          {negativeStock && (
                            <span className="rounded-full px-1.5 py-0.5 text-[9px] font-semibold shrink-0" style={{ background: 'var(--danger-light)', color: 'var(--danger)' }}>NEG</span>
                          )}
                          {!negativeStock && lowStock && (
                            <span className="rounded-full px-1.5 py-0.5 text-[9px] font-semibold shrink-0" style={{ background: 'var(--warning-light)', color: 'var(--warning)' }}>LOW</span>
                          )}
                        </div>
                        <p className="text-xs text-[var(--gray-500)] mt-0.5">
                          Stock: <span className={negativeStock ? 'text-[var(--danger)] font-semibold' : ''}>{item.stockQty}</span> {item.unit?.shortName || ''} | ₹{item.salePrice}
                        </p>
                      </button>
                    )
                  })}
                </div>
              )}
              <div className="border-t border-[var(--card-border)] p-2">
                <Pagination page={itemPage} totalPages={itemTotalPages} onPageChange={setItemPage} />
              </div>
            </div>

            {/* Right Panel — Item Detail */}
            <div className="flex-1 card p-5">
              {!selectedItem ? (
                <div className="flex flex-col items-center justify-center py-16 text-[var(--gray-500)]">
                  <Package size={40} strokeWidth={1.5} />
                  <p className="mt-3 text-sm">Select an item to view details</p>
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Header */}
                  <div className="flex items-start justify-between">
                    <div>
                      <h2 className="text-lg font-bold text-[var(--foreground)]">{selectedItem.name}</h2>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="rounded-full bg-[var(--background)] px-2.5 py-0.5 text-xs font-medium text-[var(--gray-500)]">
                          {selectedItem.type}
                        </span>
                        {selectedItem.itemCode && (
                          <span className="rounded bg-[var(--background)] px-2 py-0.5 text-xs font-mono text-[var(--gray-500)]">
                            {selectedItem.itemCode}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button
                        onClick={() => setShowStockAdjust(true)}
                        className="flex items-center gap-1 rounded-md border border-[var(--card-border)] px-2.5 py-1 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--primary-light)]"
                        title="Adjust stock quantity"
                      >
                        <SlidersHorizontal size={13} /> Adjust
                      </button>
                      <button
                        onClick={handleEditItem}
                        className="rounded p-1.5 text-[var(--gray-500)] hover:bg-[var(--primary-light)] hover:text-[var(--foreground)] dark:hover:text-[var(--foreground)]"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        onClick={handleDeleteItem}
                        className="rounded p-1.5 text-[var(--gray-500)] hover:bg-red-50 dark:hover:bg-red-950 hover:text-red-600 dark:hover:text-red-400"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  {/* Details Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[
                      { label: 'Sale Price', value: `₹${selectedItem.salePrice}` },
                      { label: 'Purchase Price', value: `₹${selectedItem.purchasePrice}` },
                      { label: 'Stock Qty', value: `${selectedItem.stockQty} ${selectedItem.unit?.shortName || ''}` },
                      { label: 'Stock Value', value: `₹${selectedItem.stockValue}` },
                      { label: 'HSN Code', value: selectedItem.hsnCode || '—' },
                      { label: 'Tax Rate', value: `${selectedItem.taxRate}%` },
                      { label: 'Category', value: selectedItem.category?.name || '—' },
                      { label: 'Unit', value: selectedItem.unit?.name || '—' },
                      { label: 'Wholesale Price', value: selectedItem.wholesalePrice != null ? `₹${selectedItem.wholesalePrice}` : '—' },
                    ].map(d => (
                      <div key={d.label}>
                        <p className="text-xs text-[var(--gray-500)]">{d.label}</p>
                        <p className="text-sm font-medium text-[var(--foreground)] mt-0.5">{d.value}</p>
                      </div>
                    ))}
                  </div>

                  {/* Stock Movement Timeline */}
                  <div>
                    <h3 className="text-sm font-bold text-[var(--foreground)] mb-3">Stock Movements</h3>
                    {timelineLoading ? (
                      <p className="text-sm text-[var(--gray-500)]">Loading...</p>
                    ) : itemTimeline.length === 0 ? (
                      <p className="text-sm text-[var(--gray-500)]">No stock movements yet.</p>
                    ) : (
                      <div className="overflow-x-auto rounded-lg border border-[var(--card-border)]">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="table-header">
                              <th className="px-3 py-2 text-left font-semibold text-[var(--gray-500)]">Date</th>
                              <th className="px-3 py-2 text-left font-semibold text-[var(--gray-500)]">Type</th>
                              <th className="px-3 py-2 text-left font-semibold text-[var(--gray-500)]">Reference</th>
                              <th className="px-3 py-2 text-left font-semibold text-[var(--gray-500)]">Party / Note</th>
                              <th className="px-3 py-2 text-right font-semibold text-[var(--gray-500)]">Qty Change</th>
                              <th className="px-3 py-2 text-right font-semibold text-[var(--gray-500)]">Balance</th>
                            </tr>
                          </thead>
                          <tbody>
                            {itemTimeline.map(ev => (
                              <tr key={ev.refId + ev.kind} className="table-row">
                                <td className="px-3 py-2 text-[var(--gray-500)]">{new Date(ev.at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })}</td>
                                <td className="px-3 py-2">
                                  <span
                                    className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                                    style={{
                                      background: ev.kind === 'sale' ? 'var(--danger-light)' : ev.kind === 'credit_note' ? 'var(--success-light)' : 'var(--info-light)',
                                      color:      ev.kind === 'sale' ? 'var(--danger)'       : ev.kind === 'credit_note' ? 'var(--success)'       : 'var(--info)',
                                    }}
                                  >
                                    {ev.label}
                                  </span>
                                </td>
                                <td className="px-3 py-2 font-mono text-xs text-[var(--foreground)]">{ev.ref}</td>
                                <td className="px-3 py-2 text-[var(--gray-500)] truncate max-w-[200px]">{ev.party}</td>
                                <td className="px-3 py-2 text-right font-medium" style={{ color: ev.qty >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                                  {ev.qty >= 0 ? '+' : ''}{ev.qty}
                                </td>
                                <td className="px-3 py-2 text-right font-mono text-[var(--foreground)]">{ev.balanceAfter}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Categories Tab */}
      {tab === 'CATEGORIES' && (
        <div className="space-y-4">
          {/* Add / Edit Form */}
          <div className="card p-5">
            <h2 className="mb-4 text-sm font-bold text-[var(--foreground)]">
              {editingCat ? 'Edit Category' : 'Add Category'}
            </h2>
            {catError && (
              <p className="mb-3 rounded-lg bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 px-4 py-2 text-sm text-red-600 dark:text-red-400">{catError}</p>
            )}
            <form onSubmit={handleCatSubmit} className="flex flex-col sm:flex-row gap-3 sm:items-end">
              <div className="flex-1">
                <label htmlFor={`${fieldId}-name`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Category Name</label>
                <input id={`${fieldId}-name`}
                  required
                  value={catForm.name}
                  onChange={e => setCatForm({ ...catForm, name: e.target.value })}
                  placeholder="e.g. Electronics"
                  className="w-full form-input"
                />
              </div>
              <button
                type="submit"
                className="btn btn-primary"
              >
                {editingCat ? 'Update' : 'Add'}
              </button>
              {editingCat && (
                <button
                  type="button"
                  onClick={resetCatForm}
                  className="btn btn-outline"
                >
                  Cancel
                </button>
              )}
            </form>
          </div>

          {/* Table */}
          {catLoading ? (
            <SkeletonTable rows={4} cols={3} />
          ) : (
            <div className="overflow-x-auto card">
              <table className="w-full text-sm">
                <thead>
                  <tr className="table-header">
                    <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)]">Name</th>
                    <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)]">Items</th>
                    <th className="px-4 py-3 text-right font-semibold text-[var(--gray-500)]">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map(c => (
                    <tr key={c.id} className="table-row">
                      <td className="px-4 py-3 font-medium text-[var(--foreground)]">{c.name}</td>
                      <td className="px-4 py-3 text-[var(--gray-500)]">{c._count?.items || 0}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1">
                          <button
                            onClick={() => { setEditingCat(c); setCatForm({ name: c.name }); setCatError('') }}
                            className="rounded p-1.5 text-[var(--gray-500)] hover:bg-[var(--primary-light)] hover:text-[var(--foreground)] dark:hover:text-[var(--foreground)]"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            onClick={() => handleDeleteCat(c)}
                            className="rounded p-1.5 text-[var(--gray-500)] hover:bg-red-50 dark:hover:bg-red-950 hover:text-red-600 dark:hover:text-red-400"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {categories.length === 0 && (
                    <tr><td colSpan={3} className="px-4 py-8 text-center text-[var(--gray-500)]">No categories yet</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Units Tab */}
      {tab === 'UNITS' && (
        <div className="space-y-4">
          {/* Add / Edit Form */}
          <div className="card p-5">
            <h2 className="mb-4 text-sm font-bold text-[var(--foreground)]">
              {editingUnit ? 'Edit Unit' : 'Add Unit'}
            </h2>
            {unitError && (
              <p className="mb-3 rounded-lg bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 px-4 py-2 text-sm text-red-600 dark:text-red-400">{unitError}</p>
            )}
            <form onSubmit={handleUnitSubmit} className="flex flex-col sm:flex-row gap-3 sm:items-end">
              <div className="flex-1">
                <label htmlFor={`${fieldId}-name`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Unit Name</label>
                <input id={`${fieldId}-name`}
                  required
                  value={unitForm.name}
                  onChange={e => setUnitForm({ ...unitForm, name: e.target.value })}
                  placeholder="e.g. Pieces"
                  className="w-full form-input"
                />
              </div>
              <div className="flex-1">
                <label htmlFor={`${fieldId}-shortName`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Short Name</label>
                <input id={`${fieldId}-shortName`}
                  required
                  value={unitForm.shortName}
                  onChange={e => setUnitForm({ ...unitForm, shortName: e.target.value })}
                  placeholder="e.g. Pcs"
                  className="w-full form-input"
                />
              </div>
              <button
                type="submit"
                className="btn btn-primary"
              >
                {editingUnit ? 'Update' : 'Add'}
              </button>
              {editingUnit && (
                <button
                  type="button"
                  onClick={resetUnitForm}
                  className="btn btn-outline"
                >
                  Cancel
                </button>
              )}
            </form>
          </div>

          {/* Table */}
          {unitLoading ? (
            <SkeletonTable rows={4} cols={4} />
          ) : (
            <div className="overflow-x-auto card">
              <table className="w-full text-sm">
                <thead>
                  <tr className="table-header">
                    <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)]">Name</th>
                    <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)]">Short Name</th>
                    <th className="px-4 py-3 text-left font-semibold text-[var(--gray-500)]">Items</th>
                    <th className="px-4 py-3 text-right font-semibold text-[var(--gray-500)]">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {units.map(u => (
                    <tr key={u.id} className="table-row">
                      <td className="px-4 py-3 font-medium text-[var(--foreground)]">{u.name}</td>
                      <td className="px-4 py-3 text-[var(--gray-500)]">{u.shortName}</td>
                      <td className="px-4 py-3 text-[var(--gray-500)]">{u._count?.items || 0}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1">
                          <button
                            onClick={() => { setEditingUnit(u); setUnitForm({ name: u.name, shortName: u.shortName }); setUnitError('') }}
                            className="rounded p-1.5 text-[var(--gray-500)] hover:bg-[var(--primary-light)] hover:text-[var(--foreground)] dark:hover:text-[var(--foreground)]"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            onClick={() => handleDeleteUnit(u)}
                            className="rounded p-1.5 text-[var(--gray-500)] hover:bg-red-50 dark:hover:bg-red-950 hover:text-red-600 dark:hover:text-red-400"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {units.length === 0 && (
                    <tr><td colSpan={4} className="px-4 py-8 text-center text-[var(--gray-500)]">No units yet</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Add/Edit Item Modal */}
      {showItemForm && (
        <AddItemForm
          item={editingItem}
          categories={categories}
          units={units}
          onClose={() => { setShowItemForm(false); setEditingItem(null) }}
          onSaved={handleItemSaved}
        />
      )}

      {showStockAdjust && selectedItem && (
        <StockAdjustModal
          item={selectedItem}
          onClose={() => setShowStockAdjust(false)}
          onSaved={(newQty) => {
            setShowStockAdjust(false)
            setSelectedItem(s => s ? { ...s, stockQty: newQty } : s)
            setItems(arr => arr.map(i => i.id === selectedItem.id ? { ...i, stockQty: newQty } : i))
            toast.success('Stock adjusted')
          }}
        />
      )}
    </div>
  )
}
