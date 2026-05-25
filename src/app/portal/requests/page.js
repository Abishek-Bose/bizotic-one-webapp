'use client'

import { useEffect, useState, useRef } from 'react'
import PortalNav from '@/components/portal/PortalNav'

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
  const [uploadingId, setUploadingId] = useState('')
  const [msg, setMsg] = useState('')
  const fileRefs = useRef({})

  async function load() {
    setLoading(true)
    try {
      const res = await fetch('/api/portal/document-requests')
      const data = await res.json().catch(() => ({}))
      setRequests(data.requests || [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  async function upload(requestId) {
    const input = fileRefs.current[requestId]
    const file = input?.files?.[0]
    if (!file) { setMsg('Choose a file first.'); return }
    setMsg('')
    setUploadingId(requestId)
    try {
      const fd = new FormData()
      fd.append('requestId', requestId)
      fd.append('file', file)
      const res = await fetch('/api/portal/document-requests', { method: 'POST', body: fd })
      if (res.ok) { await load() }
      else { const d = await res.json().catch(() => ({})); setMsg(d.error || 'Upload failed.') }
    } catch {
      setMsg('Network error.')
    } finally {
      setUploadingId('')
    }
  }

  const open = requests.filter((r) => r.status === 'OPEN')
  const history = requests.filter((r) => r.status !== 'OPEN')

  return (
    <>
      <PortalNav />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="mb-6 text-2xl font-bold">Document requests</h1>
        {msg && <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-600">{msg}</p>}

        {loading ? (
          <p className="text-slate-500">Loading…</p>
        ) : (
          <div className="space-y-8">
            <section>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Pending ({open.length})</h2>
              {open.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-400">Nothing requested right now.</div>
              ) : (
                <div className="space-y-3">
                  {open.map((r) => (
                    <div key={r.id} className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                      <div className="mb-2">
                        <p className="font-medium text-slate-900">{r.title}</p>
                        {r.note && <p className="text-sm text-slate-600">{r.note}</p>}
                        {r.dueDate && <p className="mt-1 text-xs text-slate-500">Needed by {fmt(r.dueDate)}</p>}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="file"
                          ref={(el) => { fileRefs.current[r.id] = el }}
                          className="text-sm text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-indigo-600 file:px-3 file:py-1.5 file:text-white"
                        />
                        <button
                          onClick={() => upload(r.id)}
                          disabled={uploadingId === r.id}
                          className="rounded-lg bg-indigo-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                        >
                          {uploadingId === r.id ? 'Uploading…' : 'Upload'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {history.length > 0 && (
              <section>
                <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">History</h2>
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <table className="w-full text-sm">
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
              </section>
            )}
          </div>
        )}
      </main>
    </>
  )
}
