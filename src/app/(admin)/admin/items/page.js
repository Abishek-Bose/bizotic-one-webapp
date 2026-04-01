'use client'

import { useState, useEffect } from 'react'
import { Plus, Pencil, Trash2, Search, Package, Box } from 'lucide-react'
import { SkeletonTable } from '@/components/Skeleton'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'
import ExportButton from '@/components/ExportButton'
import AddItemForm from '@/components/billing/AddItemForm'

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
        <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">Items</h1>
      </div>

      {/* Tab Bar */}
      <div className="flex flex-wrap gap-2">
        {TABS.map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
              tab === t
                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-700'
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
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
              <input
                placeholder="Search name, code, HSN..."
                value={itemSearch}
                onChange={e => setItemSearch(e.target.value)}
                className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 py-1.5 pl-9 pr-3 text-sm outline-none focus:border-zinc-900 dark:focus:border-zinc-400 w-full sm:w-56"
              />
            </div>
            <div className="flex items-center gap-3">
              <ExportButton columns={EXPORT_COLUMNS} rows={items} filename={`items-${tab.toLowerCase()}`} title={`${tab} Report`} />
              <button
                onClick={handleAddItem}
                className="flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
              >
                <Plus size={16} /> Add Item
              </button>
            </div>
          </div>

          {/* Master-Detail Layout */}
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Left Panel — Item List */}
            <div className="w-full lg:w-80 flex-shrink-0 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
              {itemsLoading ? (
                <div className="p-4 space-y-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="h-12 rounded-lg bg-zinc-100 dark:bg-zinc-800 animate-pulse" />
                  ))}
                </div>
              ) : items.length === 0 ? (
                <div className="p-8 text-center text-sm text-zinc-400 dark:text-zinc-500">
                  No {tab.toLowerCase()} found
                </div>
              ) : (
                <div className="divide-y divide-zinc-100 dark:divide-zinc-800 max-h-[60vh] overflow-y-auto">
                  {items.map(item => (
                    <button
                      key={item.id}
                      onClick={() => handleSelectItem(item)}
                      className={`w-full text-left px-4 py-3 transition-colors ${
                        selectedItem?.id === item.id
                          ? 'bg-zinc-100 dark:bg-zinc-800'
                          : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/50'
                      }`}
                    >
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">{item.name}</p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                        Stock: {item.stockQty} {item.unit?.shortName || ''} | ₹{item.salePrice}
                      </p>
                    </button>
                  ))}
                </div>
              )}
              <div className="border-t border-zinc-200 dark:border-zinc-800 p-2">
                <Pagination page={itemPage} totalPages={itemTotalPages} onPageChange={setItemPage} />
              </div>
            </div>

            {/* Right Panel — Item Detail */}
            <div className="flex-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
              {!selectedItem ? (
                <div className="flex flex-col items-center justify-center py-16 text-zinc-400 dark:text-zinc-500">
                  <Package size={40} strokeWidth={1.5} />
                  <p className="mt-3 text-sm">Select an item to view details</p>
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Header */}
                  <div className="flex items-start justify-between">
                    <div>
                      <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">{selectedItem.name}</h2>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="rounded-full bg-zinc-100 dark:bg-zinc-800 px-2.5 py-0.5 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                          {selectedItem.type}
                        </span>
                        {selectedItem.itemCode && (
                          <span className="rounded bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-xs font-mono text-zinc-500 dark:text-zinc-400">
                            {selectedItem.itemCode}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button
                        onClick={handleEditItem}
                        className="rounded p-1.5 text-zinc-400 dark:text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-700 dark:hover:text-zinc-300"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        onClick={handleDeleteItem}
                        className="rounded p-1.5 text-zinc-400 dark:text-zinc-500 hover:bg-red-50 dark:hover:bg-red-950 hover:text-red-600 dark:hover:text-red-400"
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
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">{d.label}</p>
                        <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 mt-0.5">{d.value}</p>
                      </div>
                    ))}
                  </div>

                  {/* Transaction History */}
                  {selectedItem.invoiceItems && selectedItem.invoiceItems.length > 0 && (
                    <div>
                      <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 mb-3">Recent Transactions</h3>
                      <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50">
                              <th className="px-3 py-2 text-left font-medium text-zinc-500 dark:text-zinc-400">Invoice</th>
                              <th className="px-3 py-2 text-left font-medium text-zinc-500 dark:text-zinc-400">Client</th>
                              <th className="px-3 py-2 text-left font-medium text-zinc-500 dark:text-zinc-400">Date</th>
                              <th className="px-3 py-2 text-left font-medium text-zinc-500 dark:text-zinc-400">Qty</th>
                              <th className="px-3 py-2 text-left font-medium text-zinc-500 dark:text-zinc-400">Total</th>
                              <th className="px-3 py-2 text-left font-medium text-zinc-500 dark:text-zinc-400">Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {selectedItem.invoiceItems.map(ii => (
                              <tr key={ii.id} className="border-b border-zinc-100 dark:border-zinc-800 last:border-0">
                                <td className="px-3 py-2 font-mono text-xs text-zinc-700 dark:text-zinc-300">{ii.invoice?.invoiceNumber}</td>
                                <td className="px-3 py-2 text-zinc-600 dark:text-zinc-400">{ii.invoice?.client?.clientName}</td>
                                <td className="px-3 py-2 text-zinc-600 dark:text-zinc-400">{new Date(ii.invoice?.invoiceDate).toLocaleDateString()}</td>
                                <td className="px-3 py-2 text-zinc-600 dark:text-zinc-400">{ii.qty}</td>
                                <td className="px-3 py-2 font-medium text-zinc-900 dark:text-zinc-100">₹{ii.total}</td>
                                <td className="px-3 py-2">
                                  <span className="rounded-full bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                                    {ii.invoice?.status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {selectedItem.invoiceItems && selectedItem.invoiceItems.length === 0 && (
                    <p className="text-sm text-zinc-400 dark:text-zinc-500">No transactions yet</p>
                  )}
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
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
            <h2 className="mb-4 text-sm font-bold text-zinc-900 dark:text-zinc-100">
              {editingCat ? 'Edit Category' : 'Add Category'}
            </h2>
            {catError && (
              <p className="mb-3 rounded-lg bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 px-4 py-2 text-sm text-red-600 dark:text-red-400">{catError}</p>
            )}
            <form onSubmit={handleCatSubmit} className="flex flex-col sm:flex-row gap-3 sm:items-end">
              <div className="flex-1">
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Category Name</label>
                <input
                  required
                  value={catForm.name}
                  onChange={e => setCatForm({ ...catForm, name: e.target.value })}
                  placeholder="e.g. Electronics"
                  className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
                />
              </div>
              <button
                type="submit"
                className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
              >
                {editingCat ? 'Update' : 'Add'}
              </button>
              {editingCat && (
                <button
                  type="button"
                  onClick={resetCatForm}
                  className="rounded-lg bg-zinc-100 dark:bg-zinc-800 px-4 py-2 text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700"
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
            <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50">
                    <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Name</th>
                    <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Items</th>
                    <th className="px-4 py-3 text-right font-medium text-zinc-500 dark:text-zinc-400">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map(c => (
                    <tr key={c.id} className="border-b border-zinc-100 dark:border-zinc-800 last:border-0">
                      <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100">{c.name}</td>
                      <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{c._count?.items || 0}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1">
                          <button
                            onClick={() => { setEditingCat(c); setCatForm({ name: c.name }); setCatError('') }}
                            className="rounded p-1.5 text-zinc-400 dark:text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-700 dark:hover:text-zinc-300"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            onClick={() => handleDeleteCat(c)}
                            className="rounded p-1.5 text-zinc-400 dark:text-zinc-500 hover:bg-red-50 dark:hover:bg-red-950 hover:text-red-600 dark:hover:text-red-400"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {categories.length === 0 && (
                    <tr><td colSpan={3} className="px-4 py-8 text-center text-zinc-400 dark:text-zinc-500">No categories yet</td></tr>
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
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
            <h2 className="mb-4 text-sm font-bold text-zinc-900 dark:text-zinc-100">
              {editingUnit ? 'Edit Unit' : 'Add Unit'}
            </h2>
            {unitError && (
              <p className="mb-3 rounded-lg bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 px-4 py-2 text-sm text-red-600 dark:text-red-400">{unitError}</p>
            )}
            <form onSubmit={handleUnitSubmit} className="flex flex-col sm:flex-row gap-3 sm:items-end">
              <div className="flex-1">
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Unit Name</label>
                <input
                  required
                  value={unitForm.name}
                  onChange={e => setUnitForm({ ...unitForm, name: e.target.value })}
                  placeholder="e.g. Pieces"
                  className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
                />
              </div>
              <div className="flex-1">
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Short Name</label>
                <input
                  required
                  value={unitForm.shortName}
                  onChange={e => setUnitForm({ ...unitForm, shortName: e.target.value })}
                  placeholder="e.g. Pcs"
                  className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
                />
              </div>
              <button
                type="submit"
                className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
              >
                {editingUnit ? 'Update' : 'Add'}
              </button>
              {editingUnit && (
                <button
                  type="button"
                  onClick={resetUnitForm}
                  className="rounded-lg bg-zinc-100 dark:bg-zinc-800 px-4 py-2 text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700"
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
            <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50">
                    <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Name</th>
                    <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Short Name</th>
                    <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Items</th>
                    <th className="px-4 py-3 text-right font-medium text-zinc-500 dark:text-zinc-400">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {units.map(u => (
                    <tr key={u.id} className="border-b border-zinc-100 dark:border-zinc-800 last:border-0">
                      <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100">{u.name}</td>
                      <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{u.shortName}</td>
                      <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{u._count?.items || 0}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1">
                          <button
                            onClick={() => { setEditingUnit(u); setUnitForm({ name: u.name, shortName: u.shortName }); setUnitError('') }}
                            className="rounded p-1.5 text-zinc-400 dark:text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-700 dark:hover:text-zinc-300"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            onClick={() => handleDeleteUnit(u)}
                            className="rounded p-1.5 text-zinc-400 dark:text-zinc-500 hover:bg-red-50 dark:hover:bg-red-950 hover:text-red-600 dark:hover:text-red-400"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {units.length === 0 && (
                    <tr><td colSpan={4} className="px-4 py-8 text-center text-zinc-400 dark:text-zinc-500">No units yet</td></tr>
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
    </div>
  )
}
