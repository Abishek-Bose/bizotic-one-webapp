'use client'

import { useCallback, useEffect, useState } from 'react'
import PortalNav from '@/components/portal/PortalNav'
import DropZone from '@/components/portal/DropZone'

const STATUS_BADGE = {
  OPEN: 'bg-amber-100 text-amber-700',
  FULFILLED: 'bg-emerald-100 text-emerald-700',
  CANCELLED: 'bg-slate-100 text-slate-500',
}

function fmt(d) {
  return d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : null
}

export default function PortalRequestsPage() {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/portal/document-requests')
      const data = await res.json().catch(() => ({}))
      setRequests(data.requests || [])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  // The DropZone calls this per file. For a request fulfilment we only attach
  // the FIRST successful upload to the request (one file fulfils the request);
  // any additional files dropped on the same zone go up as standalone
  // documents (same POST sans requestId).
  const makeUploader = useCallback((requestId) => {
    let firstAttached = false
    return async (file) => {
      const fd = new FormData()
      fd.append('file', file)
      if (!firstAttached) {
        fd.append('requestId', requestId)
        firstAttached = true
      }
      const res = await fetch('/api/portal/document-requests', { method: 'POST', body: fd })
      if (!res.ok) {
        const d = await res.json().catch(() => ({}))
        throw new Error(d.error || 'Upload failed')
      }
    }
  }, [])

  const open = requests.filter((r) => r.status === 'OPEN')
  const history = requests.filter((r) => r.status !== 'OPEN')

  return (
    <>
      <PortalNav />
      <main className="mx-auto max-w-5xl px-4 py-6 sm:py-8">
        <h1 className="mb-6 text-2xl font-bold">Document requests</h1>

        {loading ? (
          <p className="text-slate-500">Loading…</p>
        ) : (
          <div className="space-y-8">
            <section>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
                Pending ({open.length})
              </h2>
              {open.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-400">
                  Nothing requested right now.
                </div>
              ) : (
                <div className="space-y-3">
                  {open.map((r) => (
                    <div key={r.id} className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                      <div className="mb-3">
                        <p className="font-medium text-slate-900">{r.title}</p>
                        {r.note && <p className="text-sm text-slate-600">{r.note}</p>}
                        {r.dueDate && <p className="mt-1 text-xs text-slate-500">Needed by {fmt(r.dueDate)}</p>}
                      </div>
                      <DropZone
                        uploadFile={makeUploader(r.id)}
                        onComplete={load}
                        hint="Drop the file here to fulfil this request"
                      />
                    </div>
                  ))}
                </div>
              )}
            </section>

            {history.length > 0 && (
              <section>
                <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">History</h2>
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-100 text-sm">
                      <tbody>
                        {history.map((r) => (
                          <tr key={r.id} className="border-b border-slate-100 last:border-0">
                            <td className="px-4 py-3 font-medium text-slate-800">{r.title}</td>
                            <td className="px-4 py-3 text-right">
                              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[r.status]}`}>{r.status}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>
            )}
          </div>
        )}
      </main>
    </>
  )
}
