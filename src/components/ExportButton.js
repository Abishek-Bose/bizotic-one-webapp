'use client'

import { useState } from 'react'
import { Download, ChevronDown } from 'lucide-react'
import { exportCSV, exportPDF } from '@/lib/export'

export default function ExportButton({ columns, rows, filename, title }) {
  const [open, setOpen] = useState(false)
  const [exporting, setExporting] = useState(false)

  async function handleExport(type) {
    setOpen(false)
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
        className="flex items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <Download size={14} className={exporting ? 'animate-bounce' : ''} />
        Export
        <ChevronDown size={12} />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full mt-1 z-20 w-36 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-lg overflow-hidden">
            <button
              onClick={() => handleExport('csv')}
              className="w-full px-3 py-2 text-left text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
            >
              Download CSV
            </button>
            <button
              onClick={() => handleExport('pdf')}
              className="w-full px-3 py-2 text-left text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
            >
              Download PDF
            </button>
          </div>
        </>
      )}
    </div>
  )
}
