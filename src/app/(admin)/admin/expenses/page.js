'use client'

import { useState, useEffect, useId } from 'react'
import { Plus, Receipt, Upload, X } from 'lucide-react'
import { SkeletonTable } from '@/components/Skeleton'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'
import DateInput from '@/components/DateInput'

const CATEGORIES = ['Salary', 'Travel', 'Food', 'Office Supplies', 'Communication', 'Software', 'Marketing', 'Miscellaneous', 'Other']

export default function AdminExpensesPage() {
  const [expenses, setExpenses] = useState([])
  const fieldId = useId()
  const [loading, setLoading] = useState(true)
  const [categoryFilter, setCategoryFilter] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [showForm, setShowForm] = useState(false)
  const toast = useToast()

  // Form state
  const [form, setForm] = useState({ category: 'Miscellaneous', amount: '', date: new Date().toISOString().split('T')[0], description: '', receiptUrl: '' })
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  async function fetchExpenses() {
    setLoading(true)
    const params = new URLSearchParams()
    if (categoryFilter) params.set('category', categoryFilter)
    if (dateFrom) params.set('from', dateFrom)
    if (dateTo) params.set('to', dateTo)
    params.set('page', String(page))
    params.set('limit', '20')
    const res = await fetch(`/api/expenses?${params}`)
    if (res.ok) {
      const data = await res.json()
      setExpenses(data.expenses || [])
      setTotalPages(data.totalPages || 1)
    }
    setLoading(false)
  }

  useEffect(() => { fetchExpenses() }, [categoryFilter, dateFrom, dateTo, page])
  useEffect(() => { setPage(1) }, [categoryFilter, dateFrom, dateTo])

  const totalAmount = expenses.reduce((sum, e) => sum + (e.amount || 0), 0)

  const handleUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch('/api/upload', { method: 'POST', body: formData })
      const data = await res.json()
      if (data.url) setForm(prev => ({ ...prev, receiptUrl: data.url }))
    } catch { /* ignore */ }
    setUploading(false)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.amount || !form.date) return
    setSaving(true)
    try {
      const res = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          category: form.category === 'Other' ? (form.customCategory || 'Other') : form.category,
          amount: parseFloat(form.amount),
          receiptUrl: form.receiptUrl || null,
          description: form.description || null,
        }),
      })
      if (res.ok) {
        toast.success('Expense added')
        setShowForm(false)
        setForm({ category: 'Miscellaneous', amount: '', date: new Date().toISOString().split('T')[0], description: '', receiptUrl: '' })
        fetchExpenses()
      } else {
        const data = await res.json()
        toast.error(data.error || 'Failed')
      }
    } catch { toast.error('Network error') }
    setSaving(false)
  }

  const inputClass = 'rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] px-2.5 py-1.5 text-xs outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]'

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-xl font-bold"  style={{ color: 'var(--foreground)' }}>Expenses</h1>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center justify-center gap-2 btn btn-primary w-full sm:w-auto"
        >
          <Plus size={16} /> Add Expense
        </button>
      </div>

      {/* Summary */}
      <div className="card p-4">
        <p className="text-sm text-[var(--gray-500)]">Total Expenses</p>
        <p className="text-lg font-bold text-[var(--foreground)]">₹{totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)} className={`${inputClass} w-full sm:w-auto`}>
          <option value="">All Categories</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto sm:ml-auto">
          <DateInput value={dateFrom} onChange={e => setDateFrom(e.target.value)} className={`${inputClass} flex-1 sm:flex-none`} />
          <span className="text-xs text-[var(--gray-500)]">to</span>
          <DateInput value={dateTo} onChange={e => setDateTo(e.target.value)} className={`${inputClass} flex-1 sm:flex-none`} />
          {(dateFrom || dateTo) && (
            <button onClick={() => { setDateFrom(''); setDateTo('') }} className="rounded-lg bg-[var(--background)] px-2 py-1.5 text-xs font-medium text-[var(--gray-500)]">Clear</button>
          )}
        </div>
      </div>

      {/* Table */}
      {loading ? <SkeletonTable rows={6} cols={6} /> : (
        <div className="overflow-x-auto card">
          <table className="w-full text-sm min-w-[600px]">
            <thead>
              <tr className="table-header">
                <th className="px-4 py-3 text-left font-medium text-[var(--gray-500)] whitespace-nowrap">Date</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--gray-500)] whitespace-nowrap">Category</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--gray-500)] whitespace-nowrap">Description</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--gray-500)] whitespace-nowrap">User</th>
                <th className="px-4 py-3 text-left font-medium text-[var(--gray-500)] whitespace-nowrap">Receipt</th>
                <th className="px-4 py-3 text-right font-medium text-[var(--gray-500)] whitespace-nowrap">Amount</th>
              </tr>
            </thead>
            <tbody>
              {expenses.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-12 text-center text-[var(--gray-500)]"><Receipt size={32} className="mx-auto mb-2" /><p>No expenses found</p></td></tr>
              ) : (
                expenses.map(exp => (
                  <tr key={exp.id} className="table-row hover:bg-[var(--primary-light)]/30">
                    <td className="px-4 py-3 text-[var(--gray-500)]">{new Date(exp.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })}</td>
                    <td className="px-4 py-3"><span className="rounded bg-[var(--background)] px-2 py-0.5 text-xs font-medium text-[var(--gray-500)]">{exp.category}</span></td>
                    <td className="px-4 py-3 text-[var(--foreground)] max-w-xs truncate">{exp.description || '—'}</td>
                    <td className="px-4 py-3 text-[var(--gray-500)]">{exp.user?.name || '—'}</td>
                    <td className="px-4 py-3">{exp.receiptUrl ? <a href={exp.receiptUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 text-xs hover:underline">View</a> : <span className="text-[var(--gray-500)] text-xs">—</span>}</td>
                    <td className="px-4 py-3 text-right font-medium text-[var(--foreground)]">₹{(exp.amount || 0).toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />

      {/* Add Expense Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4" onClick={() => setShowForm(false)}>
          <div className="w-full max-w-md rounded-t-xl sm:rounded-xl border border-[var(--card-border)] bg-[var(--card-bg)] shadow-xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-[var(--card-border)] px-5 py-3.5">
              <h3 className="text-sm font-semibold text-[var(--foreground)]">Add Expense</h3>
              <button onClick={() => setShowForm(false)} className="text-[var(--gray-500)] hover:text-[var(--foreground)] dark:hover:text-[var(--foreground)]"><X size={18} /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div>
                <label htmlFor={`${fieldId}-category`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Category</label>
                <select id={`${fieldId}-category`} value={form.category} onChange={e => setForm(prev => ({ ...prev, category: e.target.value, customCategory: '' }))} className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] outline-none">
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                {form.category === 'Other' && (
                  <input
                    value={form.customCategory || ''}
                    onChange={e => setForm(prev => ({ ...prev, customCategory: e.target.value }))}
                    placeholder="Enter category name"
                    className="mt-2 w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] placeholder-[var(--gray-500)] outline-none focus:border-[var(--primary)] dark:focus:border-[var(--primary)]"
                    required
                  />
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor={`${fieldId}-amount`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Amount <span className="text-red-500">*</span></label>
                  <input id={`${fieldId}-amount`} type="number" min="0" step="0.01" value={form.amount} onChange={e => setForm(prev => ({ ...prev, amount: e.target.value }))} required className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] outline-none" />
                </div>
                <div>
                  <label htmlFor={`${fieldId}-date`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Date <span className="text-red-500">*</span></label>
                  <DateInput id={`${fieldId}-date`} value={form.date} onChange={e => setForm(prev => ({ ...prev, date: e.target.value }))} required className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] outline-none" />
                </div>
              </div>
              <div>
                <label htmlFor={`${fieldId}-description`} className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Description</label>
                <textarea id={`${fieldId}-description`} value={form.description} onChange={e => setForm(prev => ({ ...prev, description: e.target.value }))} rows={2} placeholder="Optional" className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] placeholder-[var(--gray-500)] outline-none resize-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Receipt</label>
                <label className="flex items-center gap-2 cursor-pointer rounded-lg border border-dashed border-[var(--card-border)] px-4 py-3 text-sm text-[var(--gray-500)]">
                  <Upload size={16} />
                  {uploading ? 'Uploading...' : form.receiptUrl ? 'Receipt uploaded' : 'Upload receipt'}
                  <input type="file" accept="image/*,.pdf" onChange={handleUpload} className="hidden" />
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="rounded-lg bg-[var(--background)] px-4 py-2 text-sm font-medium text-[var(--gray-500)]">Cancel</button>
                <button type="submit" disabled={saving} className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white dark:text-[var(--foreground)] disabled:opacity-50">{saving ? 'Saving...' : 'Add Expense'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
