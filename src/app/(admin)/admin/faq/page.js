'use client'

import { useState, useEffect, useId } from 'react'
import { Search, Plus, Star, MoreVertical, Pencil, Trash2 } from 'lucide-react'
import { SkeletonTable } from '@/components/Skeleton'
import { useToast } from '@/components/Toast'
import Pagination from '@/components/Pagination'
import ExportButton from '@/components/ExportButton'

const EXPORT_COLUMNS = [
  { label: 'Question', accessor: f => f.question },
  { label: 'Category', accessor: f => f.category },
  { label: 'Answer', accessor: f => f.answer },
  { label: 'Status', accessor: f => f.status },
  { label: 'Created At', accessor: f => new Date(f.createdAt).toLocaleString() },
]

const CATEGORIES = [
  'Services',
  'Advertising',
  'Media',
  'Content Marketing',
  'Social Marketing',
  'Health Care',
]

export default function AdminFaqPage() {
  const toast = useToast()
  const [faqs, setFaqs] = useState([])
  const fieldId = useId()
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [actionMenu, setActionMenu] = useState(null)

  const [form, setForm] = useState({ question: '', answer: '', category: 'Services', status: 'Active' })

  async function fetchFaqs() {
    setLoading(true)
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    params.set('page', String(page))
    params.set('limit', '10')
    try {
      const res = await fetch(`/api/faq?${params}`)
      const data = await res.json()
      setFaqs(data.faqs || [])
      setTotalPages(data.totalPages || 1)
      setTotal(data.total || 0)
    } catch {
      toast.error('Failed to load FAQs')
    }
    setLoading(false)
  }

  useEffect(() => { fetchFaqs() }, [search, page])

  function openAdd() {
    setEditing(null)
    setForm({ question: '', answer: '', category: 'Services', status: 'Active' })
    setShowForm(true)
  }

  function openEdit(faq) {
    setEditing(faq)
    setForm({ question: faq.question, answer: faq.answer, category: faq.category, status: faq.status })
    setShowForm(true)
    setActionMenu(null)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.question || !form.answer || !form.category) {
      toast.error('All fields are required')
      return
    }
    try {
      const url = editing ? `/api/faq/${editing.id}` : '/api/faq'
      const method = editing ? 'PUT' : 'POST'
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
      if (!res.ok) throw new Error()
      toast.success(editing ? 'FAQ updated' : 'FAQ created')
      setShowForm(false)
      fetchFaqs()
    } catch {
      toast.error('Failed to save FAQ')
    }
  }

  async function handleDelete(id) {
    if (!confirm('Delete this FAQ?')) return
    setActionMenu(null)
    try {
      const res = await fetch(`/api/faq/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
      toast.success('FAQ deleted')
      fetchFaqs()
    } catch {
      toast.error('Failed to delete FAQ')
    }
  }

  function formatDate(d) {
    const dt = new Date(d)
    return dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) +
      ', ' + dt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
  }

  return (
    <div className="p-6">
      {/* Page header */}
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-bold" style={{ color: 'var(--foreground)' }}>FAQ</h1>
          <span
            className="text-xs font-semibold px-1.5 py-0.5 rounded"
            style={{ background: 'var(--success)', color: '#fff', minWidth: 24, textAlign: 'center' }}
          >
            {total}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton columns={EXPORT_COLUMNS} rows={faqs} filename="faqs" title="FAQ Export" />
        </div>
      </div>
      {/* Breadcrumb */}
      <p className="text-xs mb-5" style={{ color: 'var(--gray-500)' }}>
        Home &nbsp;&rsaquo;&nbsp; FAQ
      </p>

      {/* Search + Add */}
      <div className="card p-4 mb-0">
        <div className="flex items-center justify-between mb-4">
          <div className="relative" style={{ width: 200 }}>
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--gray-400)' }} />
            <input
              type="text"
              placeholder="Search"
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1) }}
              className="w-full"
              style={{
                height: 36,
                fontSize: 13,
                padding: '0 12px 0 32px',
                background: 'transparent',
                color: 'var(--foreground)',
                border: '1px solid var(--border-color)',
                borderRadius: 6,
                outline: 'none',
              }}
            />
          </div>
          <button className="btn btn-primary btn-sm" onClick={openAdd}>
            <Plus size={16} />
            Add FAQ
          </button>
        </div>

        {/* Table */}
        {loading ? (
          <SkeletonTable rows={6} cols={6} />
        ) : faqs.length === 0 ? (
          <div className="text-center py-12 text-sm" style={{ color: 'var(--gray-500)' }}>
            No FAQs found. Click "Add FAQ" to create one.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="w-full" style={{ minWidth: 900 }}>
              <thead>
                <tr className="table-header">
                  <th style={{ width: 40, padding: '12px 8px' }}>
                    <input type="checkbox" style={{ accentColor: 'var(--primary)' }} />
                  </th>
                  <th style={{ width: 36, padding: '12px 4px' }}></th>
                  <th className="text-left text-xs font-semibold" style={{ padding: '12px 16px', color: 'var(--foreground)' }}>Questions</th>
                  <th className="text-left text-xs font-semibold" style={{ padding: '12px 16px', color: 'var(--foreground)' }}>Category</th>
                  <th className="text-left text-xs font-semibold" style={{ padding: '12px 16px', color: 'var(--foreground)' }}>Answers</th>
                  <th className="text-left text-xs font-semibold" style={{ padding: '12px 16px', color: 'var(--foreground)' }}>Created at</th>
                  <th className="text-left text-xs font-semibold" style={{ padding: '12px 16px', color: 'var(--foreground)' }}>Status</th>
                  <th className="text-center text-xs font-semibold" style={{ padding: '12px 16px', color: 'var(--foreground)', width: 60 }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {faqs.map(faq => (
                  <tr key={faq.id} className="table-row">
                    <td style={{ padding: '12px 8px' }}>
                      <input type="checkbox" style={{ accentColor: 'var(--primary)' }} />
                    </td>
                    <td style={{ padding: '12px 4px' }}>
                      <Star size={16} style={{ color: 'var(--gray-300)' }} />
                    </td>
                    <td className="text-sm" style={{ padding: '12px 16px', color: 'var(--foreground)', maxWidth: 280 }}>
                      <span className="line-clamp-1">{faq.question}</span>
                    </td>
                    <td className="text-sm" style={{ padding: '12px 16px', color: 'var(--gray-500)' }}>
                      {faq.category}
                    </td>
                    <td className="text-sm" style={{ padding: '12px 16px', color: 'var(--gray-500)', maxWidth: 350 }}>
                      <span className="line-clamp-1">{faq.answer}</span>
                    </td>
                    <td className="text-sm" style={{ padding: '12px 16px', color: 'var(--gray-500)', whiteSpace: 'nowrap' }}>
                      {formatDate(faq.createdAt)}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <span
                        className="text-xs font-medium px-2.5 py-1 rounded-full"
                        style={{
                          background: faq.status === 'Active' ? 'var(--success)' : 'var(--gray-300)',
                          color: '#fff',
                        }}
                      >
                        {faq.status}
                      </span>
                    </td>
                    <td className="text-center relative" style={{ padding: '12px 16px' }}>
                      <button
                        onClick={() => setActionMenu(actionMenu === faq.id ? null : faq.id)}
                        className="p-1 rounded transition-colors"
                        style={{ color: 'var(--gray-500)' }}
                      >
                        <MoreVertical size={16} />
                      </button>
                      {actionMenu === faq.id && (
                        <>
                          <div className="fixed inset-0 z-10" onClick={() => setActionMenu(null)} />
                          <div
                            className="absolute right-4 top-full z-20 dropdown-menu"
                            style={{ width: 130 }}
                          >
                            <button className="dropdown-item w-full text-left flex items-center gap-2" onClick={() => openEdit(faq)}>
                              <Pencil size={15} /> Edit
                            </button>
                            <button className="dropdown-item w-full text-left flex items-center gap-2 text-red-500" onClick={() => handleDelete(faq.id)}>
                              <Trash2 size={15} /> Delete
                            </button>
                          </div>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-4">
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.4)' }}>
          <form
            onSubmit={handleSubmit}
            className="card p-6"
            style={{ width: 500, maxHeight: '90vh', overflowY: 'auto' }}
            onClick={e => e.stopPropagation()}
          >
            <h2 className="text-lg font-bold mb-4" style={{ color: 'var(--foreground)' }}>
              {editing ? 'Edit FAQ' : 'Add FAQ'}
            </h2>

            <label htmlFor={`${fieldId}-question`} className="block text-xs font-medium mb-1" style={{ color: 'var(--gray-500)' }}>Question</label>
            <input id={`${fieldId}-question`}
              type="text"
              value={form.question}
              onChange={e => setForm({ ...form, question: e.target.value })}
              className="w-full mb-3"
              style={{
                height: 38,
                fontSize: 13,
                padding: '0 12px',
                background: 'transparent',
                color: 'var(--foreground)',
                border: '1px solid var(--border-color)',
                borderRadius: 6,
                outline: 'none',
              }}
            />

            <label htmlFor={`${fieldId}-category`} className="block text-xs font-medium mb-1" style={{ color: 'var(--gray-500)' }}>Category</label>
            <select id={`${fieldId}-category`}
              value={form.category}
              onChange={e => setForm({ ...form, category: e.target.value })}
              className="w-full mb-3"
              style={{
                height: 38,
                fontSize: 13,
                padding: '0 12px',
                background: 'transparent',
                color: 'var(--foreground)',
                border: '1px solid var(--border-color)',
                borderRadius: 6,
                outline: 'none',
              }}
            >
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>

            <label htmlFor={`${fieldId}-answer`} className="block text-xs font-medium mb-1" style={{ color: 'var(--gray-500)' }}>Answer</label>
            <textarea id={`${fieldId}-answer`}
              value={form.answer}
              onChange={e => setForm({ ...form, answer: e.target.value })}
              rows={3}
              className="w-full mb-3"
              style={{
                fontSize: 13,
                padding: '8px 12px',
                background: 'transparent',
                color: 'var(--foreground)',
                border: '1px solid var(--border-color)',
                borderRadius: 6,
                outline: 'none',
                resize: 'vertical',
              }}
            />

            <label htmlFor={`${fieldId}-status`} className="block text-xs font-medium mb-1" style={{ color: 'var(--gray-500)' }}>Status</label>
            <select id={`${fieldId}-status`}
              value={form.status}
              onChange={e => setForm({ ...form, status: e.target.value })}
              className="w-full mb-4"
              style={{
                height: 38,
                fontSize: 13,
                padding: '0 12px',
                background: 'transparent',
                color: 'var(--foreground)',
                border: '1px solid var(--border-color)',
                borderRadius: 6,
                outline: 'none',
              }}
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>

            <div className="flex items-center justify-end gap-2">
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowForm(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary btn-sm">{editing ? 'Update' : 'Create'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
