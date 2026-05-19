'use client'

import { useState, useId } from 'react'
import { Search, RefreshCw, AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react'
import PageHeader from '@/components/PageHeader'

const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9][A-Z][0-9A-Z]$/

const STATUS_BADGE = {
  Active:    'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
  Cancelled: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
  Suspended: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300',
  Inactive:  'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
}

// Indian FY runs Apr → Mar; build recent FY labels as "YYYY-YY".
function buildFyOptions() {
  const now = new Date()
  const m = now.getMonth() + 1
  const y = now.getFullYear()
  const currentStart = m >= 4 ? y : y - 1
  const out = []
  for (let i = 0; i < 4; i++) {
    const s = currentStart - i
    out.push(`${s}-${String(s + 1).slice(2)}`)
  }
  return out
}

// Group filed GSTR3B returns by quarter to derive Quarterly vs Monthly frequency.
function frequencyByQuarter(returns) {
  // ret_prd is "MMYYYY"
  const months = new Set()
  for (const r of returns || []) {
    if ((r.rtntype || '').toUpperCase() === 'GSTR3B' && (r.status || '').toLowerCase() === 'filed' && r.ret_prd) {
      months.add(r.ret_prd.slice(0, 2))
    }
  }
  const isQuarterly = months.size > 0 && months.size <= 4
  return ['Apr-Jun', 'Jul-Sep', 'Oct-Dec', 'Jan-Mar'].map(q => ({
    quarter: q,
    frequency: isQuarterly ? 'Quarterly' : (months.size === 0 ? '—' : 'Monthly'),
  }))
}

// Compose the GST portal address object into a single human-readable line.
// Shape (when present): { bnm, bno, flno, st, loc, dst, stcd, pncd, lt, lg, ... }
function formatAddress(addr) {
  if (!addr) return ''
  if (typeof addr === 'string') return addr
  if (typeof addr !== 'object') return String(addr)
  const parts = [
    addr.flno, addr.bno, addr.bnm, addr.st, addr.loc, addr.dst, addr.stcd, addr.pncd,
  ].map(s => (s == null ? '' : String(s).trim())).filter(Boolean)
  return parts.join(', ')
}

// Coerce any value that might come back as an object into a renderable string.
function renderableValue(value) {
  if (value == null) return ''
  if (typeof value === 'string' || typeof value === 'number') return String(value)
  // GST portal sometimes returns nested {addr, ntr} for principal address.
  if (typeof value === 'object') {
    if (value.addr) return formatAddress(value.addr)
    if (Array.isArray(value)) return value.map(renderableValue).filter(Boolean).join(', ')
    // Generic fallback so we never throw — collapse keys to a comma list.
    return Object.values(value).map(renderableValue).filter(Boolean).join(', ')
  }
  return String(value)
}

function PortalField({ label, value, mono, danger }) {
  const text = renderableValue(value)
  return (
    <div>
      <div className="text-sm font-bold text-[var(--foreground)]">{label}</div>
      <div className={`mt-1 text-sm ${danger ? 'text-red-600' : 'text-[var(--foreground)]'} ${mono ? 'font-mono' : ''}`}>
        {text ? text : <span className="text-[var(--gray-500)]">—</span>}
      </div>
    </div>
  )
}

function Section({ title, children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen)
  const fieldId = useId()
  return (
    <div className="rounded-lg border border-[var(--card-border)] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="flex w-full items-center justify-between bg-[var(--background)] px-4 py-2.5 text-left text-sm font-semibold text-[var(--primary)] hover:bg-[var(--primary-light)]"
      >
        {title}
        {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>
      {open && <div className="bg-[var(--card-bg)] px-4 py-4">{children}</div>}
    </div>
  )
}

export default function GstTaxpayerPage() {
  const [gstin, setGstin] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const [searchedGstin, setSearchedGstin] = useState('')
  const [unavailable, setUnavailable] = useState(false)

  // Filing-table state
  const [fy, setFy] = useState(buildFyOptions()[0])
  const [showTable, setShowTable] = useState(false)
  const [showFreq, setShowFreq] = useState(false)
  const [returns, setReturns] = useState([])
  const [returnsLoading, setReturnsLoading] = useState(false)
  const [returnsError, setReturnsError] = useState('')

  async function handleSearch(e) {
    e.preventDefault()
    setError('')
    setResult(null)
    setShowTable(false)
    setShowFreq(false)
    setReturns([])
    setReturnsError('')
    const cleaned = gstin.trim().toUpperCase()
    if (!GSTIN_RE.test(cleaned)) {
      setError('Enter a valid 15-character GSTIN (e.g. 27AAAAA0000A1Z5)')
      return
    }
    setLoading(true)
    try {
      const res = await fetch(`/api/gst/search?gstin=${encodeURIComponent(cleaned)}`)
      const data = await res.json()
      if (!res.ok) {
        if (data.code === 'MASTERSINDIA_NOT_SUBSCRIBED') {
          setUnavailable(true)
          setError('GSTIN search isn\'t included in the current Masters India subscription.')
        } else {
          setError(data.error || 'Failed to fetch taxpayer details')
        }
        return
      }
      setResult(data.data)
      setSearchedGstin(cleaned)
    } catch {
      setError('Network error while contacting GST portal')
    } finally {
      setLoading(false)
    }
  }

  async function loadReturns() {
    if (!searchedGstin) return
    setReturnsError('')
    setReturnsLoading(true)
    try {
      const res = await fetch(`/api/gst/returns?gstin=${encodeURIComponent(searchedGstin)}&fy=${encodeURIComponent(fy)}`)
      const data = await res.json()
      if (!res.ok) {
        setReturnsError(data.error || 'Failed to fetch filing history')
        setReturns([])
        return
      }
      setReturns(data.returns || [])
    } catch {
      setReturnsError('Network error while fetching filing history')
      setReturns([])
    } finally {
      setReturnsLoading(false)
    }
  }

  async function handleShowTable() {
    setShowTable(true)
    setShowFreq(false)
    if (returns.length === 0) await loadReturns()
  }

  async function handleShowFrequency() {
    setShowFreq(true)
    setShowTable(false)
    if (returns.length === 0) await loadReturns()
  }

  const r = result || {}
  const status = r.sts || ''
  const freqRows = frequencyByQuarter(returns)

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={['Home', 'GST', 'Search Taxpayer']}
        title="Search GST Taxpayer"
      />

      {/* Search bar */}
      <div className="card p-5">
        <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="mb-1 block text-xs font-medium text-[var(--gray-500)]">
              GSTIN / UIN of the Taxpayer *
            </label>
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--gray-500)]" />
              <input
                type="text"
                value={gstin}
                onChange={e => { setGstin(e.target.value); setError(''); setUnavailable(false) }}
                placeholder="e.g. 27AAAAA0000A1Z5"
                maxLength={15}
                disabled={unavailable}
                className="form-input w-full pl-9! font-mono uppercase"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={loading || unavailable}
            className="btn btn-primary flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            {loading ? 'Searching…' : 'Search'}
          </button>
        </form>
        {error && (
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
            <AlertTriangle size={15} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {result && (
        <>
          {/* Search Result header */}
          <div className="text-base font-semibold text-[var(--primary)]">
            Search Result based on GSTIN/UIN : <span className="font-mono">{r.gstin || searchedGstin}</span>
          </div>

          {/* Identity row */}
          <div className="rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] p-4">
            <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
              <PortalField label="Legal Name of Business" value={r.lgnm} />
              <PortalField label="Trade Name" value={r.tradeNam || r.tradenam} />
              <PortalField label="Effective Date of registration" value={r.rgdt} />
            </div>
          </div>

          {/* Constitution / Status / Type */}
          <div className="rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] p-4">
            <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
              <PortalField label="Constitution of Business" value={r.ctb} />
              <div>
                <div className="text-sm font-bold text-[var(--foreground)]">GSTIN / UIN Status</div>
                <div className="mt-1">
                  {status ? (
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE[status] || STATUS_BADGE.Inactive}`}>
                      {status}
                    </span>
                  ) : (
                    <span className="text-[var(--gray-500)] text-sm">—</span>
                  )}
                </div>
              </div>
              <PortalField label="Taxpayer Type" value={r.dty} />
            </div>
          </div>

          {/* Jurisdictions / Address */}
          <div className="rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] p-4">
            <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <div className="text-sm font-bold text-[var(--foreground)]">Administrative Office</div>
                <div className="mt-1 text-sm text-[var(--foreground)]">
                  <div className="text-[var(--gray-500)]">(JURISDICTION - CENTER)</div>
                  {r.ctj
                    ? <div>{r.ctj}</div>
                    : <span className="text-[var(--gray-500)]">—</span>}
                </div>
              </div>
              <div>
                <div className="text-sm font-bold text-[var(--foreground)]">Other Office</div>
                <div className="mt-1 text-sm text-[var(--foreground)]">
                  <div className="text-[var(--gray-500)]">(JURISDICTION - STATE)</div>
                  {r.stj
                    ? <div>{r.stj}</div>
                    : <span className="text-[var(--gray-500)]">—</span>}
                </div>
              </div>
              <div>
                <div className="text-sm font-bold text-[var(--foreground)]">Principal Place of Business</div>
                <div className="mt-1 text-sm text-[var(--foreground)]">
                  {r.pradr?.addr ? formatAddress(r.pradr.addr) : (renderableValue(r.pradr || r.padr) || <span className="text-[var(--gray-500)]">—</span>)}
                </div>
                {r.pradr?.ntr && (
                  <div className="mt-1 text-xs text-[var(--gray-500)]">Nature of Business: {r.pradr.ntr}</div>
                )}
              </div>
            </div>
          </div>

          {/* Verification row */}
          <div className="rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] p-4">
            <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
              <PortalField label="Whether Aadhaar Authenticated?" value={r.adhrVFlag || r.aadhaarAuth} />
              <PortalField label="Whether e-KYC Verified?" value={r.ekycVFlag || r.ekyc} />
              <PortalField label="Date of Cancellation" value={r.cxdt || (r.sts === 'Cancelled' ? '' : 'Not Applicable')} />
            </div>
          </div>

          {/* Collapsible: Nature of Core Business Activity */}
          <Section title="Nature Of Core Business Activity">
            {r.nbaActv || r.coreBus || r.pradr?.ntr ? (
              <div className="text-sm font-medium text-red-600">
                {renderableValue(r.nbaActv || r.coreBus || r.pradr?.ntr)}
              </div>
            ) : (
              <div className="text-sm text-[var(--gray-500)]">Not returned by the configured GST API.</div>
            )}
          </Section>

          {/* Collapsible: Nature of Business Activities */}
          <Section title="Nature of Business Activities">
            {Array.isArray(r.nba) && r.nba.length > 0 ? (
              <ol className="list-decimal pl-6 text-sm text-[var(--foreground)] space-y-1">
                {r.nba.map((item, i) => (
                  <li key={i}>{renderableValue(item)}</li>
                ))}
              </ol>
            ) : r.nba ? (
              <div className="text-sm text-[var(--foreground)]">{renderableValue(r.nba)}</div>
            ) : (
              <div className="text-sm text-[var(--gray-500)]">Not returned by the configured GST API.</div>
            )}
          </Section>

          {/* Filing controls */}
          <div className="rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] p-4">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label htmlFor={`${fieldId}-fy`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Financial Year</label>
                <select id={`${fieldId}-fy`}
                  value={fy}
                  onChange={e => { setFy(e.target.value); setReturns([]); setShowTable(false); setShowFreq(false) }}
                  className="form-input"
                >
                  {buildFyOptions().map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>
              <button
                type="button"
                onClick={handleShowTable}
                disabled={returnsLoading}
                className="btn btn-primary disabled:opacity-50"
              >
                {returnsLoading && showTable ? 'Loading…' : 'SHOW FILING TABLE'}
              </button>
              <button
                type="button"
                onClick={handleShowFrequency}
                disabled={returnsLoading}
                className="btn btn-secondary disabled:opacity-50"
              >
                {returnsLoading && showFreq ? 'Loading…' : 'SHOW RETURN FILING FREQUENCY'}
              </button>
            </div>
            {returnsError && (
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                <AlertTriangle size={15} className="mt-0.5 shrink-0" />
                <span>{returnsError}</span>
              </div>
            )}
          </div>

          {/* Filing table */}
          {showTable && !returnsError && (
            <div className="card overflow-hidden">
              <div className="border-b border-[var(--card-border)] px-4 py-3 text-sm font-semibold text-[var(--primary)]">
                Filing Table — GSTIN/UIN : <span className="font-mono">{searchedGstin}</span> · FY {fy}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="table-header">
                      <th className="px-4 py-2 text-left">Return Type</th>
                      <th className="px-4 py-2 text-left">Period (MMYYYY)</th>
                      <th className="px-4 py-2 text-left">Date of Filing</th>
                      <th className="px-4 py-2 text-left">ARN</th>
                      <th className="px-4 py-2 text-left">Mode</th>
                      <th className="px-4 py-2 text-left">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {returns.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-sm text-[var(--gray-500)]">
                          {returnsLoading ? 'Loading…' : 'No filings found for this period.'}
                        </td>
                      </tr>
                    ) : (
                      returns.map((row, i) => (
                        <tr key={i} className="border-b border-[var(--table-border)]">
                          <td className="px-4 py-2 font-medium">{row.rtntype}</td>
                          <td className="px-4 py-2 font-mono text-xs">{row.ret_prd}</td>
                          <td className="px-4 py-2">{row.dof || '—'}</td>
                          <td className="px-4 py-2 font-mono text-xs">{row.arn || '—'}</td>
                          <td className="px-4 py-2">{row.mof || '—'}</td>
                          <td className="px-4 py-2">
                            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                              (row.status || '').toLowerCase() === 'filed'
                                ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300'
                                : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            }`}>
                              {row.status || '—'}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Filing frequency */}
          {showFreq && !returnsError && (
            <div className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-[var(--card-border)] px-4 py-3">
                <span className="text-sm font-semibold text-[var(--primary)]">
                  Search Result based on GSTIN/UIN : <span className="font-mono">{searchedGstin}</span>
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-[var(--primary)] text-white">
                      <th className="px-4 py-2 text-left">Financial Year</th>
                      {freqRows.map((q, i) => (
                        <th key={`q${i}`} className="px-4 py-2 text-left">Quarter</th>
                      ))}
                    </tr>
                    <tr className="bg-[var(--primary)] text-white">
                      <th className="px-4 py-2 text-left"></th>
                      {freqRows.map((q, i) => (
                        <th key={`f${i}`} className="px-4 py-2 text-left">Frequency</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="px-4 py-2 font-medium">{fy}</td>
                      {freqRows.map((q, i) => (
                        <td key={i} className="px-4 py-2">
                          <div className="font-medium">{q.quarter}</div>
                          <div className="text-xs text-[var(--gray-500)]">{q.frequency}</div>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="px-4 py-3 text-xs text-[var(--gray-500)]">
                * Frequency is derived from the count of filed GSTR3B returns for the selected financial year
                (≤4 per FY ⇒ Quarterly / QRMP). “Not Applicable” implies the taxpayer is not registered, cancelled,
                or under the Composition scheme.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  )
}
