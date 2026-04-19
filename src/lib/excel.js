import * as XLSX from 'xlsx'

/**
 * Convert an array of objects to an XLSX file buffer.
 * @param {Array<Object>} rows
 * @param {string} sheetName
 * @returns {Buffer}
 */
export function rowsToXlsxBuffer(rows, sheetName = 'Sheet1') {
  const ws = XLSX.utils.json_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, sheetName)
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })
}

/**
 * Parse an uploaded XLSX/CSV file buffer into rows.
 * @param {ArrayBuffer | Buffer} buffer
 * @returns {Array<Object>}
 */
export function bufferToRows(buffer) {
  const wb = XLSX.read(buffer, { type: 'buffer' })
  const sheet = wb.Sheets[wb.SheetNames[0]]
  return XLSX.utils.sheet_to_json(sheet, { defval: null })
}

/**
 * Build a downloadable XLSX HTTP response.
 * @param {Buffer} buffer
 * @param {string} filename
 * @returns {Response}
 */
export function xlsxResponse(buffer, filename) {
  return new Response(buffer, {
    status: 200,
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  })
}
