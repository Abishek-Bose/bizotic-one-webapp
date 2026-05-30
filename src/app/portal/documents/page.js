'use client'

import { useCallback, useEffect, useState } from 'react'
import PortalNav from '@/components/portal/PortalNav'
import DropZone from '@/components/portal/DropZone'

export default function PortalDocumentsPage() {
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(() => {
    setLoading(true)
    fetch('/api/portal/documents')
      .then((r) => (r.ok ? r.json() : { documents: [] }))
      .then((d) => setDocuments(d.documents || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])
  useEffect(load, [load])

  // Per-file uploader — DropZone calls this once per dropped/picked file. The
  // existing API takes one file per request, so we just loop. Rejecting from
  // the promise marks the row as error in the queue UI.
  const uploadOne = useCallback(async (file) => {
    const fd = new FormData()
    fd.append('file', file)
    const res = await fetch('/api/portal/documents', { method: 'POST', body: fd })
    if (!res.ok) {
      const d = await res.json().catch(() => ({}))
      throw new Error(d.error || 'Upload failed')
    }
  }, [])

  return (
    <>
      <PortalNav />
      <main className="mx-auto max-w-5xl px-4 py-6 sm:py-8">
        <h1 className="mb-4 text-2xl font-bold">Documents</h1>

        <div className="mb-6">
          <DropZone uploadFile={uploadOne} onComplete={load} hint="Drop files here, or click to pick" />
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          {/* overflow-x-auto so the table can scroll horizontally on phones
              instead of clipping the Download column off-screen. */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-120 text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-slate-500">
                  <th className="px-4 py-2 font-medium">Name</th>
                  <th className="px-4 py-2 font-medium">Uploaded</th>
                  <th className="px-4 py-2 font-medium">By</th>
                  <th className="px-4 py-2 font-medium"></th>
                </tr>
              </thead>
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
                      <a href={d.fileUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-indigo-600 hover:underline">
                        Download
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </>
  )
}
