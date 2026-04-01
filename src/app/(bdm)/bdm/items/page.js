'use client'

import { useState, useEffect } from 'react'
import { Search, Package, ShoppingCart, Wrench, IndianRupee } from 'lucide-react'
import { SkeletonTable } from '@/components/Skeleton'
import Pagination from '@/components/Pagination'
import ExportButton from '@/components/ExportButton'

const TABS = ['PRODUCTS', 'SERVICES']

const EXPORT_COLUMNS = [
  { label: 'Name', accessor: i => i.name },
  { label: 'Type', accessor: i => i.type },
  { label: 'HSN', accessor: i => i.hsnCode || '' },
  { label: 'Sale Price', accessor: i => i.salePrice || 0 },
  { label: 'Purchase Price', accessor: i => i.purchasePrice || 0 },
  { label: 'Stock Qty', accessor: i => i.stockQty || 0 },
  { label: 'Stock Value', accessor: i => i.stockValue || 0 },
]

export default function BdmItemsPage() {
  const [tab, setTab] = useState('PRODUCTS')
  const [items, setItems] = useState([])
  const [selectedItem, setSelectedItem] = useState(null)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)

  // Summary
  const [summary, setSummary] = useState({ products: 0, services: 0, stockValue: 0 })

  async function fetchItems() {
    setLoading(true)
    const type = tab === 'PRODUCTS' ? 'product' : 'service'
    const params = new URLSearchParams()
    params.set('type', type)
    if (search) params.set('search', search)
    params.set('page', String(page))
    params.set('limit', '20')
    const res = await fetch(`/api/items?${params}`)
    const data = await res.json()
    setItems(data.items || [])
    setTotalPages(data.totalPages || 1)
    setLoading(false)
  }

  async function fetchSummary() {
    const [prodRes, svcRes] = await Promise.all([
      fetch('/api/items?type=product&limit=1'),
      fetch('/api/items?type=service&limit=1'),
    ])
    const prodData = await prodRes.json()
    const svcData = await svcRes.json()

    // Fetch all products to compute total stock value
    const allRes = await fetch('/api/items?type=product&limit=1000')
    const allData = await allRes.json()
    const totalStockValue = (allData.items || []).reduce((sum, i) => sum + (i.stockValue || 0), 0)

    setSummary({
      products: prodData.total || 0,
      services: svcData.total || 0,
      stockValue: totalStockValue,
    })
  }

  async function fetchItemDetail(id) {
    const res = await fetch(`/api/items/${id}`)
    const data = await res.json()
    if (res.ok) setSelectedItem(data.item)
  }

  useEffect(() => { fetchSummary() }, [])

  useEffect(() => {
    setSelectedItem(null)
    fetchItems()
  }, [tab, search, page])

  useEffect(() => { setPage(1) }, [search, tab])

  const summaryCards = [
    { label: 'Total Products', value: summary.products, icon: ShoppingCart, color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-50 dark:bg-blue-950' },
    { label: 'Total Services', value: summary.services, icon: Wrench, color: 'text-purple-600 dark:text-purple-400', bg: 'bg-purple-50 dark:bg-purple-950' },
    { label: 'Total Stock Value', value: `₹${summary.stockValue.toLocaleString()}`, icon: IndianRupee, color: 'text-green-600 dark:text-green-400', bg: 'bg-green-50 dark:bg-green-950' },
  ]

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">Items</h1>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {summaryCards.map(c => (
          <div key={c.label} className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 flex items-center gap-3">
            <div className={`rounded-lg p-2.5 ${c.bg}`}>
              <c.icon size={18} className={c.color} />
            </div>
            <div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">{c.label}</p>
              <p className="text-lg font-bold text-zinc-900 dark:text-zinc-100">{c.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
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

      {/* Search + Export */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
          <input
            placeholder="Search name, code, HSN..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 py-1.5 pl-9 pr-3 text-sm outline-none focus:border-zinc-900 dark:focus:border-zinc-400 w-full sm:w-56"
          />
        </div>
        <ExportButton columns={EXPORT_COLUMNS} rows={items} filename={`items-${tab.toLowerCase()}`} title={`${tab} Report`} />
      </div>

      {/* Master-Detail Layout */}
      <div className="flex flex-col lg:flex-row gap-4">
        {/* Left Panel — Item List */}
        <div className="w-full lg:w-80 flex-shrink-0 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
          {loading ? (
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
                  onClick={() => fetchItemDetail(item.id)}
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
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          </div>
        </div>

        {/* Right Panel — Item Detail (Read-Only) */}
        <div className="flex-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
          {!selectedItem ? (
            <div className="flex flex-col items-center justify-center py-16 text-zinc-400 dark:text-zinc-500">
              <Package size={40} strokeWidth={1.5} />
              <p className="mt-3 text-sm">Select an item to view details</p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Header */}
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

              {/* Details Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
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
    </div>
  )
}
