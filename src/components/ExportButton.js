'use client'

import { useState } from 'react'
import { Download, ChevronDown, FileSpreadsheet, FileText } from 'lucide-react'
import { exportCSV, exportPDF } from '@/lib/export'

export default function ExportButton({ columns, rows, filename, title, excelUrl }) {
  const [open, setOpen] = useState(false)
  const [exporting, setExporting] = useState(false)

  async function handleExport(type) {
    setOpen(false)
    if (type === 'excel') {
      window.open(excelUrl, '_blank')
      return
    }
    setExporting(true)
    try {
      if (type === 'csv') {
        exportCSV(columns, rows, filename)
      } else {
        await exportPDF(columns, rows, filename, title)
      }
    } catch (err) {
      console.error('Export error:', err)
      alert('Export failed. Please try again.')
    } finally {
      setExporting(false)
    }
  }

  const disabled = !rows || rows.length === 0

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        disabled={disabled || exporting}
        className="btn btn-outline btn-sm"
      >
        <Download size={14} className={exporting ? 'animate-bounce' : ''} />
        Export
        <ChevronDown size={12} />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full mt-1 z-20 w-44 dropdown-menu">
            {excelUrl && (
              <button
                onClick={() => handleExport('excel')}
                className="dropdown-item w-full text-left flex items-center gap-2"
              >
                <FileSpreadsheet size={14} className="text-emerald-600" />
                Download Excel
              </button>
            )}
            <button
              onClick={() => handleExport('csv')}
              className="dropdown-item w-full text-left flex items-center gap-2"
            >
              <FileSpreadsheet size={14} className="text-green-600" />
              Download CSV
            </button>
            <button
              onClick={() => handleExport('pdf')}
              className="dropdown-item w-full text-left flex items-center gap-2"
            >
              <FileText size={14} className="text-red-600" />
              Download PDF
            </button>
          </div>
        </>
      )}
    </div>
  )
}
