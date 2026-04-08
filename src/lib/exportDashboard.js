// Shared dashboard export utilities — PDF and Excel.
// Both libraries are lazy-imported via dynamic import() so they don't bloat the main bundle.

/**
 * @param {object} cfg
 * @param {string} cfg.title       — page title (e.g. "Sales Overview")
 * @param {string} [cfg.subtitle]  — optional subtitle (e.g. date range string)
 * @param {Array<{label: string, value: string|number}>} [cfg.kpis]
 * @param {Array<{title: string, columns: Array<{label: string, key: string}>, rows: Array<object>}>} [cfg.tables]
 */
export async function exportDashboardPdf({ title, subtitle, kpis = [], tables = [] }) {
  const { default: jsPDF } = await import('jspdf')
  const autoTableMod = await import('jspdf-autotable')
  const autoTable = autoTableMod.default || autoTableMod.autoTable

  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' })
  const pageWidth = doc.internal.pageSize.getWidth()
  let y = 40

  // Header
  doc.setFontSize(16)
  doc.setFont('helvetica', 'bold')
  doc.text('Bizotic CRM', 40, y)
  y += 18

  doc.setFontSize(13)
  doc.setFont('helvetica', 'bold')
  doc.text(title, 40, y)
  y += 14

  if (subtitle) {
    doc.setFontSize(9)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(120)
    doc.text(subtitle, 40, y)
    doc.setTextColor(0)
    y += 16
  }

  doc.setLineWidth(0.5)
  doc.setDrawColor(220)
  doc.line(40, y, pageWidth - 40, y)
  y += 16

  // KPI block (2-column key/value)
  if (kpis.length > 0) {
    doc.setFontSize(10)
    doc.setFont('helvetica', 'bold')
    doc.text('Key Metrics', 40, y)
    y += 12

    autoTable(doc, {
      startY: y,
      head: [['Metric', 'Value']],
      body: kpis.map(k => [k.label, String(k.value ?? '')]),
      theme: 'grid',
      styles: { fontSize: 9, cellPadding: 4 },
      headStyles: { fillColor: [99, 102, 241], textColor: 255 },
      margin: { left: 40, right: 40 },
    })
    y = doc.lastAutoTable.finalY + 18
  }

  // Tables
  for (const t of tables) {
    if (y > 720) {
      doc.addPage()
      y = 40
    }
    doc.setFontSize(10)
    doc.setFont('helvetica', 'bold')
    doc.text(t.title, 40, y)
    y += 8

    autoTable(doc, {
      startY: y + 4,
      head: [t.columns.map(c => c.label)],
      body: t.rows.map(r => t.columns.map(c => String(r[c.key] ?? ''))),
      theme: 'striped',
      styles: { fontSize: 8, cellPadding: 3 },
      headStyles: { fillColor: [99, 102, 241], textColor: 255 },
      margin: { left: 40, right: 40 },
    })
    y = doc.lastAutoTable.finalY + 18
  }

  doc.save(`${title}.pdf`)
}

/**
 * @param {object} cfg — same shape as exportDashboardPdf
 */
export async function exportDashboardExcel({ title, kpis = [], tables = [] }) {
  const XLSX = await import('xlsx')
  const wb = XLSX.utils.book_new()

  // Summary sheet — KPIs
  if (kpis.length > 0) {
    const summaryData = [['Metric', 'Value'], ...kpis.map(k => [k.label, k.value ?? ''])]
    const summarySheet = XLSX.utils.aoa_to_sheet(summaryData)
    XLSX.utils.book_append_sheet(wb, summarySheet, 'Summary')
  }

  // One sheet per table
  for (const t of tables) {
    const headers = t.columns.map(c => c.label)
    const rows = t.rows.map(r => t.columns.map(c => r[c.key] ?? ''))
    const sheet = XLSX.utils.aoa_to_sheet([headers, ...rows])
    // Truncate sheet name to Excel's 31-char limit
    const safeName = (t.title || 'Sheet').slice(0, 31)
    XLSX.utils.book_append_sheet(wb, sheet, safeName)
  }

  XLSX.writeFile(wb, `${title}.xlsx`)
}
