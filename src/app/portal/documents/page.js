'use client'

import { useEffect, useState } from 'react'
import PortalNav from '@/components/portal/PortalNav'

export default function PortalDocumentsPage() {
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  function load() {
    fetch('/api/portal/documents')
      .then((r) => (r.ok ? r.json() : { documents: [] }))
      .then((d) => setDocuments(d.documents || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }
  useEffect(load, [])

  async function upload(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setError(''); setUploading(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/portal/documents', { method: 'POST', body: fd })
      if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.error || 'Upload failed') }
      load()
    } catch (err) { setError(err.message) } finally { setUploading(false); e.target.value = '' }
  }

  return (
    <>
      <PortalNav />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl font-bold">Documents</h1>
          <label className="cursor-pointer rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
            {uploading ? 'Uploading…' : 'Upload document'}
            <input type="file" className="hidden" onChange={upload} disabled={uploading} />
          </label>
        </div>
        {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-slate-200 text-left text-slate-500">
              <th className="px-4 py-2 font-medium">Name</th><th className="px-4 py-2 font-medium">Uploaded</th>
              <th className="px-4 py-2 font-medium">By</th><th className="px-4 py-2 font-medium"></th>
            </tr></thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={4} className="px-4 py-6 text-center text-slate-400">Loading…</td></tr>
              ) : documents.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-6 text-center text-slate-400">No documents yet.</td></tr>
              ) : documents.map((d) => (
                <tr key={d.id} className="border-b border-slate-100">
                  <td className="px-4 py-2 font-medium">{d.fileName}</td>
                  <td className="px-4 py-2">{new Date(d.createdAt).toLocaleDateString('en-IN')}</td>
                  <td className="px-4 py-2 text-slate-500">{d.uploadedByPortal ? 'You' : 'Your firm'}</td>
                  <td className="px-4 py-2 text-right">
                    <a href={d.fileUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-indigo-600 hover:underline">Download</a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </>
  )
}
