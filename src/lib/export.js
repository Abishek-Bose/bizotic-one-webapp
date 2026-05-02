/**
 * Export utilities for CSV and PDF generation
 */

// --- CSV Export ---
export function exportCSV(columns, rows, filename) {
  const header = columns.map(c => `"${c.label}"`).join(',')
  const body = rows.map(row =>
    columns.map(c => {
      const val = c.accessor(row)
      // Escape quotes and wrap in quotes
      const str = String(val ?? '').replace(/"/g, '""')
      return `"${str}"`
    }).join(',')
  ).join('\n')

  const csv = '\uFEFF' + header + '\n' + body // BOM for Excel UTF-8
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  downloadBlob(blob, `${filename}.csv`)
}

// --- PDF Export ---
export async function exportPDF(columns, rows, filename, title) {
  const jspdfModule = await import('jspdf')
  const jsPDF = jspdfModule.jsPDF || jspdfModule.default
  const autoTableModule = await import('jspdf-autotable')
  const autoTable = autoTableModule.default || autoTableModule.applyPlugin || autoTableModule

  const doc = new jsPDF({ orientation: columns.length > 5 ? 'landscape' : 'portrait' })

  // Title
  doc.setFontSize(16)
  doc.text(title || filename, 14, 18)

  // Date
  doc.setFontSize(9)
  doc.setTextColor(120)
  doc.text(`Generated on ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })}`, 14, 25)

  // Table
  const head = [columns.map(c => c.label)]
  const body = rows.map(row =>
    columns.map(c => String(c.accessor(row) ?? ''))
  )

  if (typeof autoTable === 'function') {
    autoTable(doc, {
      head,
      body,
      startY: 30,
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [24, 24, 27], textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [248, 248, 248] },
      margin: { left: 14, right: 14 },
    })
  } else {
    doc.autoTable({
      head,
      body,
      startY: 30,
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [24, 24, 27], textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [248, 248, 248] },
      margin: { left: 14, right: 14 },
    })
  }

  doc.save(`${filename}.pdf`)
}

// --- Helper ---
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
