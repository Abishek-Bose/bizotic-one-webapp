'use client'

import { useState, useRef } from 'react'
import { Upload, ChevronDown, FileSpreadsheet, FileDown } from 'lucide-react'

// Import a CSV file and hand the parsed rows back to the caller.
//
// Usage:
//   <ImportButton
//     columns={[
//       { label: 'Name', key: 'name' },
//       { label: 'Email', key: 'email' },
//     ]}
//     filename="leads"
//     onImport={async (rows) => { await fetch('/api/leads/import', ...) }}
//   />
//
// columns: [{ label, key }] — `label` is matched against the CSV header row
//          (case-insensitive); `key` is the field name on each returned row.
// onImport: async (rows) => void — rows is an array of objects keyed by `key`.

// Minimal RFC-4180-ish CSV parser: handles quoted fields, escaped quotes ("")
// and embedded commas / newlines.
function parseCSV(text) {
  const rows = []
  let row = []
  let field = ''
  let inQuotes = false

  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++ }
        else inQuotes = false
      } else {
        field += c
      }
    } else if (c === '"') {
      inQuotes = true
    } else if (c === ',') {
      row.push(field); field = ''
    } else if (c === '\r') {
      // ignore — handled by the \n branch
    } else if (c === '\n') {
      row.push(field); rows.push(row); row = []; field = ''
    } else {
      field += c
    }
  }
  if (field !== '' || row.length > 0) { row.push(field); rows.push(row) }

  return rows.filter(r => r.some(cell => cell.trim() !== ''))
}

export default function ImportButton({ columns, onImport, filename = 'import' }) {
  const [open, setOpen] = useState(false)
  const [importing, setImporting] = useState(false)
  const inputRef = useRef(null)

  function downloadTemplate() {
    setOpen(false)
    const header = columns.map(c => c.label).join(',')
    const blob = new Blob([header + '\n'], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${filename}-template.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function handleFile(e) {
    const file = e.target.files?.[0]
    e.target.value = '' // allow re-importing the same file
    if (!file) return

    setImporting(true)
    try {
      const text = await file.text()
      const grid = parseCSV(text)
      if (grid.length < 2) {
        alert('That CSV has no data rows. Download the template to see the expected format.')
        return
      }
      const headers = grid[0].map(h => h.trim().toLowerCase())
      const rows = grid.slice(1).map(cells => {
        const obj = {}
        columns.forEach(col => {
          const idx = headers.indexOf(col.label.toLowerCase())
          obj[col.key] = idx >= 0 ? (cells[idx] ?? '').trim() : ''
        })
        return obj
      })
      await onImport(rows)
    } catch (err) {
      console.error('Import error:', err)
      alert('Import failed. Please check the file format.')
    } finally {
      setImporting(false)
    }
  }

  return (
    <div className="relative">
      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv"
        onChange={handleFile}
        className="hidden"
      />
      <button
        onClick={() => setOpen(!open)}
        disabled={importing}
        className="btn btn-outline btn-sm"
      >
        <Upload size={14} className={importing ? 'animate-bounce' : ''} />
        {importing ? 'Importing...' : 'Import'}
        <ChevronDown size={12} />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full mt-1 z-20 w-48 dropdown-menu">
            <button
              onClick={() => { setOpen(false); inputRef.current?.click() }}
              className="dropdown-item w-full text-left flex items-center gap-2"
            >
              <FileSpreadsheet size={14} className="text-green-600" />
              Upload CSV
            </button>
            <button
              onClick={downloadTemplate}
              className="dropdown-item w-full text-left flex items-center gap-2"
            >
              <FileDown size={14} className="text-blue-600" />
              Download template
            </button>
          </div>
        </>
      )}
    </div>
  )
}
