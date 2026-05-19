'use client'

import { useState, useEffect, useMemo, useId } from 'react'
import { X } from 'lucide-react'
import Alert from '@/components/Alert'
import DateInput from '@/components/DateInput'

const STATUSES = ['PENDING', 'FILED', 'OVERDUE', 'SKIPPED']

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// Per-filing-type behavior. dueDay is the day-of-month the return is due in the
// month AFTER the filing period (monthly) or AFTER the quarter ends (quarterly).
// Annual returns (GSTR9 / GSTR9C) are due 31 December of the FY-end calendar year.
const FILING_CONFIG = {
  GSTR1:           { mode: 'monthly',   dueDay: 11 },
  GSTR1_QRMP:      { mode: 'monthly',   dueDay: 13 },
  GSTR3B:          { mode: 'monthly',   dueDay: 20 },
  GSTR3B_QRMP:     { mode: 'quarterly', dueDay: 23 },
  GST_COMPOSITION: { mode: 'quarterly', dueDay: 20 },
  GSTR9:           { mode: 'annual',    dueDay: 31, dueMonth: 12 },
  GSTR9C:          { mode: 'annual',    dueDay: 31, dueMonth: 12 },
  TDS_GST:         { mode: 'monthly',   dueDay: 10 },
}

function toMonthInput(d) {
  if (!d) return ''
  const date = new Date(d)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

function toDateInput(d) {
  if (!d) return ''
  return new Date(d).toISOString().slice(0, 10)
}

function formatMonthLabel(value) {
  if (!value) return ''
  const [yyyy, mm] = value.split('-').map(Number)
  return `${MONTH_NAMES[mm - 1]} ${yyyy}`
}

function nth(n) {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return s[(v - 20) % 10] || s[v] || s[0]
}

// Build month options: 18 months (12 past, current, 5 future).
// If `currentValue` falls outside that range (e.g. editing an old entry), prepend it.
function generateMonthOptions(currentValue) {
  const now = new Date()
  const options = []
  for (let i = 12; i >= -5; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    options.push({ value, label: `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}` })
  }
  if (currentValue && !options.find(o => o.value === currentValue)) {
    options.unshift({ value: currentValue, label: formatMonthLabel(currentValue) })
  }
  return options
}

// Build quarter options across the previous, current, and next Indian financial year.
// Indian FY: Apr–Mar. Q1=Apr–Jun, Q2=Jul–Sep, Q3=Oct–Dec, Q4=Jan–Mar.
// Stored value is the YYYY-MM of the quarter's first month.
function generateQuarterOptions(currentValue) {
  const now = new Date()
  const currentFy = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1

  const options = []
  for (let yOffset = -1; yOffset <= 1; yOffset++) {
    const fy = currentFy + yOffset
    for (let q = 0; q < 4; q++) {
      // Q1 starts in Apr (month index 3), Q4 starts in Jan of fy+1
      const startMonth = (3 + q * 3) % 12
      const startYear = q < 3 ? fy : fy + 1
      const endMonth = (startMonth + 2) % 12
      const value = `${startYear}-${String(startMonth + 1).padStart(2, '0')}`
      const label = `Q${q + 1} ${fy}-${String(fy + 1).slice(-2)} (${MONTH_NAMES[startMonth]}–${MONTH_NAMES[endMonth]} ${startYear})`
      options.push({ value, label })
    }
  }
  if (currentValue && !options.find(o => o.value === currentValue)) {
    options.unshift({ value: currentValue, label: currentValue })
  }
  return options
}

// Build annual (financial year) options spanning FY 2017-18 through FY 2049-50.
// The stored value is the YYYY-04 of the FY's start month (April), so it
// serialises into the existing `month` field.
function generateAnnualOptions(currentValue) {
  const options = []
  for (let fy = 2017; fy <= 2049; fy++) {
    const value = `${fy}-04`
    const label = `FY ${fy}-${String(fy + 1).slice(-2)} (Apr ${fy} – Mar ${fy + 1})`
    options.push({ value, label })
  }
  if (currentValue && !options.find(o => o.value === currentValue)) {
    options.unshift({ value: currentValue, label: currentValue })
  }
  return options
}

// Compute the fixed due date from the selected month + filing type.
// Monthly types are due in the month AFTER the filing month.
// Quarterly types are due in the month AFTER the quarter ends (start month + 3).
// Annual types (GSTR9 / GSTR9C) are due 31 Dec of the FY-end calendar year.
function computeDueDate(monthValue, filingType) {
  if (!monthValue) return ''
  const config = FILING_CONFIG[filingType]
  if (!config) return ''
  const [yyyy, mm] = monthValue.split('-').map(Number)
  if (config.mode === 'annual') {
    // FY runs Apr-Mar; due Dec 31 of FY-end year. e.g. FY 2025-26 (Apr 2025) → 31 Dec 2026.
    const fyEndYear = mm <= 3 ? yyyy : yyyy + 1
    return `${fyEndYear}-${String(config.dueMonth).padStart(2, '0')}-${String(config.dueDay).padStart(2, '0')}`
  }
  const offset = config.mode === 'quarterly' ? 3 : 1
  let dueMonth = mm + offset
  let dueYear = yyyy
  while (dueMonth > 12) {
    dueMonth -= 12
    dueYear += 1
  }
  return `${dueYear}-${String(dueMonth).padStart(2, '0')}-${String(config.dueDay).padStart(2, '0')}`
}

// Note: all accounting sections (GST Filings, GST Suspend, GST Notice, TDS-GST,
// etc.) source their client dropdown from the Accounting Client list.
export default function GstFilingFormModal({ open, onClose, filingType, editing, onSaved }) {
  const config = FILING_CONFIG[filingType]
  const mode = config?.mode || 'monthly'
  const isQuarterly = mode === 'quarterly'
  const isAnnual = mode === 'annual'

  const [clients, setClients] = useState([])



  useEffect(() => {

    const handler = (e) => { if (e.key === 'Escape') onClose() }

    document.addEventListener('keydown', handler)

    return () => document.removeEventListener('keydown', handler)

  }, [onClose])
  const fieldId = useId()
  const [form, setForm] = useState({
    clientId: '',
    clientName: '',
    firmName: '',
    gstNo: '',
    mobileNo: '',
    month: '',
    dueDate: '',
    status: 'PENDING',
    filedDate: '',
    notes: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  // Compute the period dropdown options from the filing type + the existing month value (if editing)
  const periodOptions = useMemo(() => {
    if (isAnnual) return generateAnnualOptions(form.month)
    if (isQuarterly) return generateQuarterOptions(form.month)
    return generateMonthOptions(form.month)
  }, [isAnnual, isQuarterly, form.month])

  // Whenever month or filingType changes, re-derive the due date so it stays "fixed".
  useEffect(() => {
    if (!form.month || !filingType) return
    const newDue = computeDueDate(form.month, filingType)
    if (newDue && newDue !== form.dueDate) {
      setForm(f => ({ ...f, dueDate: newDue }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.month, filingType])

  useEffect(() => {
    if (!open) return
    fetch('/api/accounting-clients?limit=500').then(r => r.json()).then(d => setClients(d.clients || []))
  }, [open])

  useEffect(() => {
    if (!open) return
    if (editing) {
      setForm({
        clientId: editing.accountingClientId || editing.clientId || '',
        clientName: editing.clientName || '',
        firmName: editing.firmName || '',
        gstNo: editing.gstNo || '',
        mobileNo: editing.mobileNo || '',
        month: toMonthInput(editing.month),
        dueDate: toDateInput(editing.dueDate),
        status: editing.status || 'PENDING',
        filedDate: toDateInput(editing.filedDate),
        notes: editing.notes || '',
      })
    } else {
      setForm({
        clientId: '',
        clientName: '',
        firmName: '',
        gstNo: '',
        mobileNo: '',
        month: '',
        dueDate: '',
        status: 'PENDING',
        filedDate: '',
        notes: '',
      })
    }
    setError('')
  }, [open, editing])

  // Auto-fill from the selected accounting client (including gstDetail for firmName).
  function handleClientPick(clientId) {
    if (!clientId) {
      setForm(f => ({ ...f, clientId: '' }))
      return
    }
    const client = clients.find(c => c.id === clientId)
    if (!client) return
    setForm(f => ({
      ...f,
      clientId,
      clientName: f.clientName || client.clientName || '',
      firmName: f.firmName || client.gstDetail?.firmName || '',
      gstNo: f.gstNo || client.gstin || '',
      mobileNo: f.mobileNo || client.phone || '',
    }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!form.clientName || !form.month || !form.dueDate) {
      setError('Client Name, Month, and Due Date are required')
      return
    }
    setSubmitting(true)
    try {
      const url = editing ? `/api/gst-filings/${editing.id}` : '/api/gst-filings'
      const method = editing ? 'PUT' : 'POST'
      const payload = { ...form, filingType }
      // clientId here refers to an AccountingClient — map it to the correct field.
      if (form.clientId) {
        payload.accountingClientId = form.clientId
        delete payload.clientId
      }
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Failed to save')
        return
      }
      onSaved?.(data.filing)
      onClose()
    } catch {
      setError('Network error')
    } finally {
      setSubmitting(false)
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="card w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 flex items-center justify-between border-b border-[var(--card-border)] bg-[var(--card-bg)] px-5 py-3">
          <h2 className="text-base font-bold text-[var(--foreground)]">
            {editing ? 'Edit Filing Entry' : 'Add Filing Entry'}
          </h2>
          <button onClick={onClose} className="rounded p-1 text-[var(--gray-500)] hover:bg-[var(--background)]">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {error && <Alert variant="danger">{error}</Alert>}

          <div>
            <label htmlFor={`${fieldId}-clientId`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Link Existing Client (optional — auto-fills fields)</label>
            <select id={`${fieldId}-clientId`}
              value={form.clientId}
              onChange={e => handleClientPick(e.target.value)}
              className="form-input w-full"
            >
              <option value="">— No link (manual entry) —</option>
              {clients.map(c => (
                <option key={c.id} value={c.id}>{c.clientName} ({c.clientShortCode})</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`${fieldId}-clientName`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Client Name *</label>
              <input id={`${fieldId}-clientName`}
                required
                value={form.clientName}
                onChange={e => setForm({ ...form, clientName: e.target.value })}
                className="form-input w-full"
              />
            </div>
            <div>
              <label htmlFor={`${fieldId}-firmName`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Firm Name</label>
              <input id={`${fieldId}-firmName`}
                value={form.firmName}
                onChange={e => setForm({ ...form, firmName: e.target.value })}
                className="form-input w-full"
              />
            </div>
            <div>
              <label htmlFor={`${fieldId}-gstNo`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">GST No.</label>
              <input id={`${fieldId}-gstNo`}
                value={form.gstNo}
                onChange={e => setForm({ ...form, gstNo: e.target.value })}
                className="form-input w-full font-mono text-xs"
              />
            </div>
            <div>
              <label htmlFor={`${fieldId}-mobileNo`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Mobile No.</label>
              <input id={`${fieldId}-mobileNo`}
                value={form.mobileNo}
                onChange={e => setForm({ ...form, mobileNo: e.target.value })}
                className="form-input w-full"
              />
            </div>
            <div>
              <label htmlFor={`${fieldId}-month`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">
                {isAnnual ? 'Financial Year *' : isQuarterly ? 'Quarter *' : 'Month *'}
              </label>
              <select id={`${fieldId}-month`}
                required
                value={form.month}
                onChange={e => setForm({ ...form, month: e.target.value })}
                className="form-input w-full"
              >
                <option value="">{isAnnual ? 'Select FY' : isQuarterly ? 'Select quarter' : 'Select month'}</option>
                {periodOptions.map(o => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={`${fieldId}-dueDate`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">
                Due Date <span className="text-[10px] font-normal opacity-70">(auto, {
                  isAnnual
                    ? '31st Dec of FY-end year'
                    : config?.dueDay
                      ? `${config.dueDay}${nth(config.dueDay)} of ${isQuarterly ? 'month after quarter' : 'next month'}`
                      : 'fixed'
                })</span>
              </label>
              <DateInput id={`${fieldId}-dueDate`}
                value={form.dueDate}
                disabled
                className="form-input w-full bg-[var(--background)] text-[var(--gray-500)] cursor-not-allowed"
              />
            </div>
            <div>
              <label htmlFor={`${fieldId}-status`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Status</label>
              <select id={`${fieldId}-status`}
                value={form.status}
                onChange={e => setForm({ ...form, status: e.target.value })}
                className="form-input w-full"
              >
                {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor={`${fieldId}-filedDate`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Filed Date</label>
              <DateInput id={`${fieldId}-filedDate`}
                value={form.filedDate}
                onChange={e => setForm({ ...form, filedDate: e.target.value })}
                className="form-input w-full"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor={`${fieldId}-notes`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Notes</label>
              <textarea id={`${fieldId}-notes`}
                rows={2}
                value={form.notes}
                onChange={e => setForm({ ...form, notes: e.target.value })}
                className="form-input w-full"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-[var(--card-border)] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-[var(--background)] px-4 py-2 text-sm font-medium text-[var(--gray-500)] hover:bg-[var(--gray-100)]"
            >
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn btn-primary disabled:opacity-50">
              {submitting ? 'Saving…' : editing ? 'Update Entry' : 'Add Entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
