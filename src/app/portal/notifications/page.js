'use client'

import { useEffect, useState } from 'react'
import { FileText, FileQuestion, CheckCircle2, AlertTriangle, Bell } from 'lucide-react'
import PortalNav from '@/components/portal/PortalNav'

const TYPE_ICON = {
  document_shared: FileText,
  document_requested: FileQuestion,
  filing_filed: CheckCircle2,
  filing_overdue: AlertTriangle,
}

function when(d) {
  return new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export default function PortalNotificationsPage() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    try {
      const res = await fetch('/api/portal/notifications')
      const data = await res.json().catch(() => ({}))
      setItems(data.notifications || [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // Mark all read on open.
    fetch('/api/portal/notifications', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).catch(() => {})
  }, [])

  return (
    <>
      <PortalNav />
      <main className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="mb-6 text-2xl font-bold">Activity</h1>
        {loading ? (
          <p className="text-slate-500">Loading…</p>
        ) : items.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-400">
            <Bell size={28} className="mx-auto mb-2 opacity-50" />
            Nothing here yet.
          </div>
        ) : (
          <ul className="space-y-2">
            {items.map((n) => {
              const Icon = TYPE_ICON[n.type] || Bell
              return (
                <li key={n.id} className={`flex items-start gap-3 rounded-xl border p-4 ${n.readAt ? 'border-slate-200 bg-white' : 'border-indigo-200 bg-indigo-50'}`}>
                  <Icon size={18} className="mt-0.5 shrink-0 text-indigo-600" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-slate-900">{n.title}</p>
                    {n.body && <p className="text-sm text-slate-600">{n.body}</p>}
                    <p className="mt-1 text-xs text-slate-400">{when(n.createdAt)}</p>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </main>
    </>
  )
}
