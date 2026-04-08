'use client'

import { useState, useRef, useEffect } from 'react'
import { Download, FileText, FileSpreadsheet, ChevronDown } from 'lucide-react'

export default function ExportDropdown({ onExportPdf, onExportExcel }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    if (open) document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [open])

  function handlePdf() {
    setOpen(false)
    if (onExportPdf) onExportPdf()
    else console.warn('Export not implemented')
  }

  function handleExcel() {
    setOpen(false)
    if (onExportExcel) onExportExcel()
    else console.warn('Export not implemented')
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-2 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)]"
      >
        <Download size={13} />
        <span>Export</span>
        <ChevronDown size={13} />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1 z-30 w-44 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] py-1 shadow-lg">
          <button
            onClick={handlePdf}
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-[var(--foreground)] hover:bg-[var(--background)]"
          >
            <FileText size={14} className="text-red-500" />
            <span>Export as PDF</span>
          </button>
          <button
            onClick={handleExcel}
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-[var(--foreground)] hover:bg-[var(--background)]"
          >
            <FileSpreadsheet size={14} className="text-green-600" />
            <span>Export as Excel</span>
          </button>
        </div>
      )}
    </div>
  )
}
