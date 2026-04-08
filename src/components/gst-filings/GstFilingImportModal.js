'use client'

import { useState } from 'react'
import { X, Upload, FileSpreadsheet, AlertCircle, CheckCircle } from 'lucide-react'

export default function GstFilingImportModal({ open, onClose, filingType, onImported }) {
  const [file, setFile] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  function handleClose() {
    setFile(null)
    setError('')
    setResult(null)
    onClose()
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setResult(null)
    if (!file) {
      setError('Please choose an Excel file')
      return
    }
    setSubmitting(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('filingType', filingType)
      const res = await fetch('/api/gst-filings/import', { method: 'POST', body: fd })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Import failed')
        if (data.errors) setResult({ imported: 0, skipped: data.errors.length, errors: data.errors })
        return
      }
      setResult(data)
      onImported?.(data)
    } catch {
      setError('Network error')
    } finally {
      setSubmitting(false)
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="card w-full max-w-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-[var(--card-border)] px-5 py-3">
          <h2 className="text-base font-bold text-[var(--foreground)]">Import GST Filings from Excel</h2>
          <button onClick={handleClose} className="rounded p-1 text-[var(--gray-500)] hover:bg-[var(--background)]">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-800 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-300">
            <p className="font-semibold mb-1">Expected columns (case-insensitive, in any order):</p>
            <p>Client Name, Firm Name, GST No, Mobile, Month, Due Date, Status, Date</p>
            <p className="mt-1 text-[11px] opacity-80">
              <strong>Required:</strong> Client Name, Month, Due Date. <strong>Month</strong> can be a date, &quot;YYYY-MM&quot;, or &quot;Apr 2026&quot;.
            </p>
          </div>

          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-600 dark:border-red-800 dark:bg-red-950 dark:text-red-400">
              {error}
            </p>
          )}

          {result && result.imported > 0 && (
            <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700 dark:border-green-800 dark:bg-green-950 dark:text-green-400">
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle size={16} />
                Imported {result.imported} entries
              </div>
              {result.skipped > 0 && (
                <p className="mt-1 text-xs">{result.skipped} rows skipped due to validation errors.</p>
              )}
            </div>
          )}

          {result && result.errors && result.errors.length > 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs dark:border-amber-800 dark:bg-amber-950">
              <div className="flex items-center gap-2 font-semibold text-amber-800 dark:text-amber-300 mb-2">
                <AlertCircle size={14} />
                Validation errors (first 20):
              </div>
              <ul className="space-y-1 text-amber-700 dark:text-amber-400">
                {result.errors.map((e, i) => (
                  <li key={i}>Row {e.row}: {e.error}</li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Excel File (.xlsx, .xls)</label>
            <div className="flex items-center gap-3 rounded-lg border border-dashed border-[var(--card-border)] bg-[var(--background)] p-4">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--primary-light)]">
                <Upload size={13} />
                Choose file
                <input
                  type="file"
                  accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                  className="hidden"
                  onChange={e => setFile(e.target.files?.[0] || null)}
                />
              </label>
              {file ? (
                <span className="flex items-center gap-1.5 text-xs text-[var(--foreground)]">
                  <FileSpreadsheet size={14} className="text-green-600" />
                  {file.name}
                </span>
              ) : (
                <span className="text-xs text-[var(--gray-500)]">No file selected</span>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-[var(--card-border)] pt-4">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-lg bg-[var(--background)] px-4 py-2 text-sm font-medium text-[var(--gray-500)] hover:bg-[var(--gray-100)]"
            >
              {result?.imported > 0 ? 'Done' : 'Cancel'}
            </button>
            <button type="submit" disabled={submitting || !file} className="btn btn-primary disabled:opacity-50">
              {submitting ? 'Importing…' : 'Import'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
