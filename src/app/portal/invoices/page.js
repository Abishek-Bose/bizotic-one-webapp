'use client'

import { useEffect, useState } from 'react'
import PortalNav from '@/components/portal/PortalNav'

const OUTSTANDING = new Set(['SENT', 'PARTIALLY_PAID', 'OVERDUE', 'DRAFT'])

export default function PortalInvoicesPage() {
  const [invoices, setInvoices] = useState([])
  const [loading, setLoading] = useState(true)
  const [paying, setPaying] = useState('')
  const [msg, setMsg] = useState('')

  useEffect(() => {
    fetch('/api/portal/invoices')
      .then((r) => (r.ok ? r.json() : { invoices: [] }))
      .then((d) => setInvoices(d.invoices || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  async function payOnline(id) {
    setMsg('')
    setPaying(id)
    try {
      const res = await fetch(`/api/portal/invoices/${id}/pay`, { method: 'POST' })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data.url) { window.location.href = data.url; return }
      if (res.status === 503) { setMsg('Online payment isn’t set up. Please contact your accountant to pay this invoice.'); return }
      setMsg(data.error || 'Could not start payment.')
    } catch {
      setMsg('Network error. Please try again.')
    } finally {
      setPaying('')
    }
  }

  return (
    <>
      <PortalNav />
      <main className="mx-auto max-w-5xl px-4 py-6 sm:py-8">
        <h1 className="mb-6 text-2xl font-bold">Your invoices</h1>
        {msg && <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-700">{msg}</p>}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
          <table className="w-full min-w-140 text-sm">
            <thead><tr className="border-b border-slate-200 text-left text-slate-500">
              <th className="px-4 py-2 font-medium">Invoice #</th><th className="px-4 py-2 font-medium">Date</th>
              <th className="px-4 py-2 font-medium">Amount</th><th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 font-medium text-right">Actions</th>
            </tr></thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-400">Loading…</td></tr>
              ) : invoices.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-400">No invoices yet.</td></tr>
              ) : invoices.map((inv) => (
                <tr key={inv.id} className="border-b border-slate-100">
                  <td className="px-4 py-2 font-medium">{inv.invoiceNumber}</td>
                  <td className="px-4 py-2">{new Date(inv.invoiceDate).toLocaleDateString('en-IN')}</td>
                  <td className="px-4 py-2">₹{Number(inv.grandTotal).toLocaleString('en-IN')}</td>
                  <td className="px-4 py-2">{inv.status}</td>
                  <td className="px-4 py-2">
                    <div className="flex items-center justify-end gap-3">
                      {OUTSTANDING.has(inv.status) && (
                        <button
                          onClick={() => payOnline(inv.id)}
                          disabled={paying === inv.id}
                          className="rounded-md bg-indigo-600 px-3 py-1 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                        >
                          {paying === inv.id ? 'Starting…' : 'Pay online'}
                        </button>
                      )}
                      {inv.pdfUrl
                        ? <a href={inv.pdfUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-indigo-600 hover:underline">Download</a>
                        : <span className="text-slate-400">Not ready</span>}
                    </div>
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
