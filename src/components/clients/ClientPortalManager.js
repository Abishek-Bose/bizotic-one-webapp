'use client'

import { useEffect, useRef, useState } from 'react'
import { useToast } from '@/components/Toast'

// Staff control for a single client: enable/revoke client-portal access and
// view/upload the client's documents. Drop in wherever a client is shown
// (detail drawer/modal). Self-contained — fetches its own status.
export default function ClientPortalManager({ clientId, defaultEmail = '' }) {
  const toast = useToast()
  const [status, setStatus] = useState(null)
  const [email, setEmail] = useState(defaultEmail)
  const [busy, setBusy] = useState(false)
  const [docs, setDocs] = useState([])
  const fileRef = useRef(null)

  function loadStatus() {
    fetch(`/api/clients/${clientId}/portal`).then((r) => r.ok ? r.json() : null).then((d) => { if (d) { setStatus(d); if (d.email) setEmail(d.email) } }).catch(() => {})
  }
  function loadDocs() {
    fetch(`/api/clients/${clientId}/documents`).then((r) => r.ok ? r.json() : { documents: [] }).then((d) => setDocs(d.documents || [])).catch(() => {})
  }
  useEffect(() => { loadStatus(); loadDocs() }, [clientId]) // eslint-disable-line react-hooks/exhaustive-deps

  async function enable() {
    if (!email) { toast.error('Enter the client email first'); return }
    setBusy(true)
    try {
      const res = await fetch(`/api/clients/${clientId}/portal`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error || 'Failed')
      toast.success('Portal access enabled — invite sent')
      loadStatus()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  async function revoke() {
    setBusy(true)
    try {
      const res = await fetch(`/api/clients/${clientId}/portal`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Failed to revoke')
      toast.success('Portal access revoked')
      loadStatus()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  async function upload(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    try {
      const fd = new FormData(); fd.append('file', file)
      const res = await fetch(`/api/clients/${clientId}/documents`, { method: 'POST', body: fd })
      if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.error || 'Upload failed') }
      toast.success('Document uploaded')
      loadDocs()
    } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  return (
    <div className="space-y-5 text-sm" style={{ color: 'var(--foreground)' }}>
      <div>
        <h4 className="mb-2 font-semibold">Client portal access</h4>
        {status?.enabled ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">Enabled</span>
            <span style={{ color: 'var(--muted-foreground)' }}>{status.email}</span>
            <span className="text-xs" style={{ color: 'var(--muted-foreground)' }}>
              {status.lastLoginAt ? `Last login ${new Date(status.lastLoginAt).toLocaleDateString('en-IN')}` : 'Not signed in yet'}
            </span>
            <button onClick={revoke} disabled={busy} className="btn btn-outline btn-sm">Revoke</button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="client@email.com"
              className="rounded-lg border px-3 py-1.5" style={{ borderColor: 'var(--border)', background: 'var(--card-bg)' }} />
            <button onClick={enable} disabled={busy} className="btn btn-primary btn-sm">Enable & invite</button>
          </div>
        )}
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h4 className="font-semibold">Documents</h4>
          <label className="btn btn-outline btn-sm cursor-pointer">
            Upload
            <input ref={fileRef} type="file" className="hidden" onChange={upload} disabled={busy} />
          </label>
        </div>
        {docs.length === 0 ? (
          <p style={{ color: 'var(--muted-foreground)' }}>No documents yet.</p>
        ) : (
          <ul className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {docs.map((d) => (
              <li key={d.id} className="flex items-center justify-between py-2">
                <span>{d.fileName} <span className="text-xs" style={{ color: 'var(--muted-foreground)' }}>· {d.uploadedByPortal ? 'client' : 'staff'}</span></span>
                <a href={d.fileUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-blue-600 hover:underline">Download</a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
