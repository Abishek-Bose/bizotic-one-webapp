'use client'

import { useCallback, useEffect, useState } from 'react'
import { FileText, Download } from 'lucide-react'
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

export default function PoliciesReadOnly() {
  const [policies, setPolicies] = useState([])
  const [loading, setLoading] = useState(true)
  const toast = useToast()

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

  return (
    <div className="space-y-6">
      <PageHeader breadcrumb={['Home', 'HR', 'Policies']} title="Company Policies" />

      <div className="card">
        <div className="border-b border-[var(--card-border)] px-5 py-3">
          <h2 className="text-sm font-semibold text-[var(--foreground)]">Available Policies</h2>
          <p className="mt-0.5 text-xs text-[var(--gray-500)]">Download the PDFs to read offline.</p>
        </div>
        {loading ? (
          <div className="p-5"><SkeletonTable rows={3} cols={3} /></div>
        ) : policies.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--gray-500)]">
            No policies have been uploaded yet.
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
                  </div>
                </div>
                <a
                  href={p.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  download={p.fileName}
                  className="flex items-center gap-1.5 rounded-lg bg-[var(--primary)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--primary-hover)] shrink-0"
                >
                  <Download size={14} /> Download
                </a>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
