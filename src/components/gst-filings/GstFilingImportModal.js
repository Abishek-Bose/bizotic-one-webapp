'use client'

import { useState } from 'react'
import { X, Upload, FileSpreadsheet, AlertCircle, CheckCircle } from 'lucide-react'
import Alert from '@/components/Alert'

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
            <p className="font-semibold mb-1">One file → all sections:</p>
            <p className="mb-2">
              You can import a single workbook from <em>any</em> GST section — rows are
              automatically routed to the correct section based on each row&apos;s
              <strong> Return Type</strong>. GSTR1 rows go to GSTR1, GSTR3B rows go to
              GSTR3B, etc. You only need to import once.
            </p>
            <p className="font-semibold mb-1">Supported formats (auto-detected):</p>
            <p className="mb-2">
              <strong>1. Return Register export:</strong> multi-sheet workbook with tabs
              <em> &quot;Filed Returns&quot;</em>, <em>&quot;Overdue Returns&quot;</em>, <em>&quot;Due Returns&quot;</em>.
              Header row may start a few rows down — it&apos;s detected automatically.
              Status is taken from the sheet name.
            </p>
            <p className="mb-2">
              <strong>2. Simple template:</strong> single sheet with columns
              Client Name, Firm Name, GST No, Mobile, Month, Due Date, Status, Date.
            </p>
            <p className="font-semibold mt-2 mb-0.5">Recognised columns (case-insensitive, any order):</p>
            <p>
              Client/Company Name, Firm Name, GSTIN/GST No, Mobile No., Period/Month,
              Due Date, Filed On Date/Date, Return Type, Status, Notes
            </p>
            <p className="mt-1 text-[11px] opacity-80">
              <strong>Required:</strong> Client/Company Name and Period/Month.
              Period accepts &quot;Mar/2026&quot;, &quot;March 2026&quot;, &quot;2026-03&quot;, or a date.
              Dates accept &quot;dd/MM/yyyy&quot;.
            </p>
          </div>

          {error && <Alert variant="danger">{error}</Alert>}

          {result && (result.imported > 0 || result.updated > 0 || result.duplicatesSkipped > 0) && (
            <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700 dark:border-green-800 dark:bg-green-950 dark:text-green-400">
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle size={16} />
                Import complete
              </div>
              <ul className="mt-2 space-y-0.5 pl-1 text-xs">
                <li>• <strong>{result.imported || 0}</strong> new {(result.imported === 1) ? 'entry' : 'entries'} created</li>
                {result.updated > 0 && (
                  <li>
                    • <strong>{result.updated}</strong> existing {(result.updated === 1) ? 'entry' : 'entries'} updated
                    {result.converted > 0 && (
                      <> (<strong>{result.converted}</strong> converted between Regular ⇄ QRMP)</>
                    )}
                  </li>
                )}
                {result.duplicatesSkipped > 0 && (
                  <li>
                    • <strong>{result.duplicatesSkipped}</strong> duplicate {(result.duplicatesSkipped === 1) ? 'row' : 'rows'} skipped
                    {result.withinFileDuplicates > 0 && (
                      <> ({result.withinFileDuplicates} within the file, {result.duplicatesSkipped - result.withinFileDuplicates} already in DB)</>
                    )}
                  </li>
                )}
              </ul>
              {result.bySection && Object.keys(result.bySection).length > 0 && (
                <div className="mt-2 text-xs">
                  <p className="font-semibold mb-1">Routed to sections:</p>
                  <ul className="space-y-0.5 pl-1">
                    {Object.entries(result.bySection).map(([section, count]) => (
                      <li key={section}>
                        • <strong>{section}</strong>: {count} {count === 1 ? 'entry' : 'entries'}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-[11px] opacity-80">
                    Switch to a section from the sidebar to view its imported rows.
                  </p>
                </div>
              )}
              {result.skipped > 0 && (
                <p className="mt-2 text-xs">{result.skipped} rows skipped due to validation errors.</p>
              )}
            </div>
          )}

          {result && result.unsupportedTypes && result.unsupportedTypes.length > 0 && (
            <Alert variant="warning" className="text-xs">
              <strong>Skipped unsupported return types:</strong> {result.unsupportedTypes.join(', ')}.
              <span className="opacity-80"> Add these as new GST sections if you want to track them.</span>
            </Alert>
          )}

          {result && result.errors && result.errors.length > 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs dark:border-amber-800 dark:bg-amber-950">
              <div className="flex items-center gap-2 font-semibold text-amber-800 dark:text-amber-300 mb-2">
                <AlertCircle size={14} />
                Validation errors (first 20):
              </div>
              <ul className="space-y-1 text-amber-700 dark:text-amber-400">
                {result.errors.map((e, i) => (
                  <li key={i}>
                    {e.sheet ? `[${e.sheet}] ` : ''}Row {e.row}: {e.error}
                  </li>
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
