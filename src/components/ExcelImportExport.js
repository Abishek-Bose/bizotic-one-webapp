'use client'

import { useState, useRef } from 'react'
import { Upload, Download } from 'lucide-react'
import { useToast } from '@/components/Toast'

/**
 * Pair of buttons: Import (XLSX upload) + Export (XLSX download).
 *
 * Props:
 *   exportUrl  e.g. "/api/items/export"
 *   importUrl  e.g. "/api/items/import"
 *   label      e.g. "Items"
 *   onImported optional callback after successful import (refresh list)
 */
export default function ExcelImportExport({ exportUrl, importUrl, label = 'Data', onImported }) {
  const [busy, setBusy] = useState(false)
  const fileRef = useRef(null)
  const toast = useToast()

  function handleExport() {
    window.open(exportUrl, '_blank')
  }

  async function handleFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setBusy(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch(importUrl, { method: 'POST', body: fd })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Import failed')
      } else {
        const parts = []
        if (data.created) parts.push(`${data.created} created`)
        if (data.updated) parts.push(`${data.updated} updated`)
        if (data.skipped) parts.push(`${data.skipped} skipped`)
        toast.success(`${label} import: ${parts.join(', ') || 'no rows'}`)
        if (data.errors?.length) {
          console.warn(`${label} import errors:`, data.errors)
        }
        onImported?.()
      }
    } catch {
      toast.error('Network error')
    }
    setBusy(false)
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <div className="flex items-center gap-1.5">
      <button
        onClick={() => fileRef.current?.click()}
        disabled={busy}
        className="flex items-center gap-1.5 rounded-md border border-[var(--card-border)] px-2.5 py-1.5 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--background)] disabled:opacity-50"
        title={`Import ${label} from Excel (.xlsx)`}
      >
        <Upload size={13} />
        {busy ? 'Importing...' : 'Import'}
      </button>
      <button
        onClick={handleExport}
        className="flex items-center gap-1.5 rounded-md border border-[var(--card-border)] px-2.5 py-1.5 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--background)]"
        title={`Export ${label} to Excel`}
      >
        <Download size={13} />
        Export
      </button>
      <input
        ref={fileRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        className="hidden"
        onChange={handleFile}
      />
    </div>
  )
}
