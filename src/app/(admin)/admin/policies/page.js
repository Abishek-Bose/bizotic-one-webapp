'use client'

import { useCallback, useEffect, useId, useState } from 'react'
import { FileText, Trash2, Upload, Download } from 'lucide-react'
import { useToast } from '@/components/Toast'
import PageHeader from '@/components/PageHeader'
import { SkeletonTable } from '@/components/Skeleton'

function formatBytes(bytes) {
  if (!bytes) return '0 B'
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toFixed(1)} KB`
  return `${(kb / 1024).toFixed(2)} MB`
}

function formatDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata',
  })
}

export default function PoliciesPage() {
  const [policies, setPolicies] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [file, setFile] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const toast = useToast()
  const fieldId = useId()

  const fetchPolicies = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/policies')
      const data = await res.json()
      setPolicies(data.policies || [])
    } catch {
      toast.error('Failed to load policies')
    }
    setLoading(false)
  }, [toast])

  useEffect(() => { fetchPolicies() }, [fetchPolicies])

  async function handleUpload(e) {
    e.preventDefault()
    if (!file) { toast.error('Please choose a PDF file'); return }
    if (!title.trim()) { toast.error('Title is required'); return }

    setUploading(true)
    const fd = new FormData()
    fd.append('title', title.trim())
    fd.append('description', description.trim())
    fd.append('file', file)

    const res = await fetch('/api/policies', { method: 'POST', body: fd })
    const data = await res.json()
    if (!res.ok) {
      toast.error(data.error || 'Upload failed')
    } else {
      toast.success('Policy uploaded')
      setTitle('')
      setDescription('')
      setFile(null)
      fetchPolicies()
    }
    setUploading(false)
  }

  async function handleDelete(id) {
    if (!confirm('Delete this policy? This cannot be undone.')) return
    setDeletingId(id)
    const res = await fetch(`/api/policies/${id}`, { method: 'DELETE' })
    if (res.ok) {
      toast.success('Policy deleted')
      setPolicies(prev => prev.filter(p => p.id !== id))
    } else {
      const data = await res.json()
      toast.error(data.error || 'Delete failed')
    }
    setDeletingId(null)
  }

  return (
    <div className="space-y-6">
      <PageHeader breadcrumb={['Home', 'HR', 'Policies']} title="Company Policies" />

      <form onSubmit={handleUpload} className="card p-5 space-y-4">
        <h2 className="text-sm font-semibold text-[var(--foreground)]">Upload New Policy</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor={`${fieldId}-title`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">
              Title <span className="text-red-500">*</span>
            </label>
            <input
              id={`${fieldId}-title`}
              required
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. Leave Policy 2026"
              className="form-input w-full"
            />
          </div>
          <div>
            <label htmlFor={`${fieldId}-file`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">
              PDF file <span className="text-red-500">*</span>
            </label>
            <input
              id={`${fieldId}-file`}
              required
              type="file"
              accept="application/pdf"
              onChange={e => setFile(e.target.files?.[0] || null)}
              className="form-input w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-[var(--primary)] file:px-3 file:py-1.5 file:text-white"
            />
            <p className="mt-1 text-xs text-[var(--gray-500)]">PDF only. Max 10 MB.</p>
          </div>
        </div>
        <div>
          <label htmlFor={`${fieldId}-description`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Description</label>
          <textarea
            id={`${fieldId}-description`}
            value={description}
            onChange={e => setDescription(e.target.value)}
            rows={2}
            placeholder="Short summary (optional)"
            className="form-input w-full resize-none"
          />
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={uploading}
            className="flex items-center gap-2 btn btn-primary disabled:opacity-50"
          >
            <Upload size={16} /> {uploading ? 'Uploading…' : 'Upload Policy'}
          </button>
        </div>
      </form>

      <div className="card">
        <div className="border-b border-[var(--card-border)] px-5 py-3">
          <h2 className="text-sm font-semibold text-[var(--foreground)]">All Policies</h2>
        </div>
        {loading ? (
          <div className="p-5"><SkeletonTable rows={3} cols={4} /></div>
        ) : policies.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--gray-500)]">
            No policies uploaded yet.
          </div>
        ) : (
          <div className="divide-y divide-[var(--card-border)]">
            {policies.map(p => (
              <div key={p.id} className="flex flex-wrap items-start gap-4 px-5 py-4">
                <FileText size={20} className="mt-1 text-[var(--primary)] shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-[var(--foreground)] truncate">{p.title}</div>
                  {p.description && (
                    <div className="mt-0.5 text-xs text-[var(--gray-500)]">{p.description}</div>
                  )}
                  <div className="mt-1 text-xs text-[var(--gray-500)]">
                    {p.fileName} · {formatBytes(p.fileSize)} · Uploaded {formatDate(p.createdAt)}
                    {p.uploader?.name ? ` by ${p.uploader.name}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={p.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    download={p.fileName}
                    className="flex items-center gap-1.5 rounded-lg border border-[var(--card-border)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--background)]"
                  >
                    <Download size={14} /> Download
                  </a>
                  <button
                    onClick={() => handleDelete(p.id)}
                    disabled={deletingId === p.id}
                    className="flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-950 disabled:opacity-50"
                  >
                    <Trash2 size={14} /> {deletingId === p.id ? 'Deleting…' : 'Delete'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
