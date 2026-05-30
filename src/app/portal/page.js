'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { FileCheck, Receipt, Upload, FolderOpen, ChevronRight } from 'lucide-react'
import PortalNav from '@/components/portal/PortalNav'

const STATUS_COLORS = {
  FILED: 'bg-emerald-100 text-emerald-700',
  PENDING: 'bg-amber-100 text-amber-700',
  OVERDUE: 'bg-red-100 text-red-700',
  COMPLETED: 'bg-emerald-100 text-emerald-700',
}

function Badge({ value }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_COLORS[value] || 'bg-slate-100 text-slate-600'}`}>
      {value}
    </span>
  )
}

function fmtINR(n) {
  return `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`
}

function fmtDate(d) {
  return d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'
}

// Summary tile rendered four-up on the dashboard. Each tile is a Link to the
// matching detail page so a single tap takes the user to the action.
function SummaryTile({ icon: Icon, label, value, sublabel, href, tone = 'slate' }) {
  const tones = {
    slate: 'text-slate-600',
    amber: 'text-amber-700',
    red: 'text-red-700',
    emerald: 'text-emerald-700',
  }
  return (
    <Link
      href={href}
      className="group flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-indigo-300 hover:bg-indigo-50/40"
    >
      <span className={`flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-slate-50 ${tones[tone]}`}>
        <Icon size={18} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
        <p className="mt-0.5 text-xl font-bold text-slate-900">{value}</p>
        {sublabel && <p className="mt-0.5 truncate text-xs text-slate-500">{sublabel}</p>}
      </div>
      <ChevronRight size={16} className="mt-1 flex-none text-slate-300 group-hover:text-indigo-500" />
    </Link>
  )
}

export default function PortalStatusPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/portal/status')
      .then((r) => (r.ok ? r.json() : null))
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const s = data?.summary || {}

  return (
    <>
      <PortalNav clientName={data?.client?.clientName} />
      <main className="mx-auto max-w-5xl px-4 py-6 sm:py-8">
        <h1 className="mb-6 text-2xl font-bold text-slate-900">Your status</h1>

        {loading ? (
          <p className="text-slate-500">Loading…</p>
        ) : (
          <div className="space-y-8">
            {/* Summary tiles */}
            <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <SummaryTile
                icon={Upload}
                label="Open requests"
                value={s.openRequests || 0}
                sublabel={s.openRequests > 0 ? 'Files we need from you' : "You're all caught up"}
                href="/portal/requests"
                tone={s.openRequests > 0 ? 'amber' : 'slate'}
              />
              <SummaryTile
                icon={Receipt}
                label="Outstanding invoices"
                value={s.outstandingInvoices || 0}
                sublabel={s.outstandingTotal ? `Total ${fmtINR(s.outstandingTotal)}` : 'Nothing due'}
                href="/portal/invoices"
                tone={s.outstandingInvoices > 0 ? 'red' : 'slate'}
              />
              <SummaryTile
                icon={FileCheck}
                label="Active work"
                value={s.activeTasks || 0}
                sublabel={s.activeTasks > 0 ? 'In progress at the firm' : 'No active work'}
                href="/portal/deadlines"
                tone={s.activeTasks > 0 ? 'emerald' : 'slate'}
              />
              <SummaryTile
                icon={FolderOpen}
                label="Recent files"
                value={data?.recentDocuments?.length || 0}
                sublabel="Shared with you"
                href="/portal/documents"
                tone="slate"
              />
            </section>

            {/* Recently shared files */}
            {data?.recentDocuments?.length > 0 && (
              <section>
                <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
                  Recently shared with you
                </h2>
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <ul className="divide-y divide-slate-100">
                    {data.recentDocuments.map((doc) => (
                      <li key={doc.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                        <div className="min-w-0 flex-1 truncate">
                          <p className="truncate font-medium text-slate-800">{doc.fileName}</p>
                          <p className="text-xs text-slate-500">{fmtDate(doc.createdAt)}</p>
                        </div>
                        <a
                          href={doc.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-none text-sm font-medium text-indigo-600 hover:underline"
                        >
                          Download
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
            )}

            {/* GST filings */}
            <section>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">GST filings</h2>
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-120 text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-left text-slate-500">
                        <th className="px-4 py-2 font-medium">Type</th>
                        <th className="px-4 py-2 font-medium">Period</th>
                        <th className="px-4 py-2 font-medium">Due</th>
                        <th className="px-4 py-2 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(data?.filings || []).length === 0 ? (
                        <tr><td colSpan={4} className="px-4 py-6 text-center text-slate-400">No filings yet.</td></tr>
                      ) : data.filings.map((f) => (
                        <tr key={f.id} className="border-b border-slate-100">
                          <td className="px-4 py-2">{f.filingType}</td>
                          <td className="px-4 py-2">{new Date(f.month).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}</td>
                          <td className="px-4 py-2">{fmtDate(f.dueDate)}</td>
                          <td className="px-4 py-2"><Badge value={f.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            {/* Work in progress */}
            <section>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Work in progress</h2>
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-120 text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-left text-slate-500">
                        <th className="px-4 py-2 font-medium">Category</th>
                        <th className="px-4 py-2 font-medium">Description</th>
                        <th className="px-4 py-2 font-medium">Deadline</th>
                        <th className="px-4 py-2 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(data?.tasks || []).length === 0 ? (
                        <tr><td colSpan={4} className="px-4 py-6 text-center text-slate-400">No active work.</td></tr>
                      ) : data.tasks.map((t) => (
                        <tr key={t.id} className="border-b border-slate-100">
                          <td className="px-4 py-2">{t.category}</td>
                          <td className="px-4 py-2 text-slate-600">{t.description}</td>
                          <td className="px-4 py-2">{fmtDate(t.deadline)}</td>
                          <td className="px-4 py-2"><Badge value={t.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          </div>
        )}
      </main>
    </>
  )
}
