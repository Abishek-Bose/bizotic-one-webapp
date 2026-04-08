import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

const ALLOWED_TYPES = ['GSTR1', 'GSTR1_QRMP', 'GSTR3B', 'GSTR3B_QRMP', 'GST_COMPOSITION']

// Map possible Excel header variations to canonical field names
const HEADER_ALIASES = {
  'client name': 'clientName',
  'client': 'clientName',
  'firm name': 'firmName',
  'firm': 'firmName',
  'gst no': 'gstNo',
  'gst no.': 'gstNo',
  'gstin': 'gstNo',
  'gst number': 'gstNo',
  'mobile no': 'mobileNo',
  'mobile no.': 'mobileNo',
  'mobile': 'mobileNo',
  'phone': 'mobileNo',
  'month': 'month',
  'due date': 'dueDate',
  'duedate': 'dueDate',
  'status': 'status',
  'date': 'filedDate',
  'filed date': 'filedDate',
  'notes': 'notes',
}

function normalizeHeader(h) {
  return HEADER_ALIASES[String(h || '').trim().toLowerCase()] || null
}

// Excel serial date → JS Date (days since 1899-12-30)
function excelSerialToDate(serial) {
  if (typeof serial !== 'number') return null
  const utcDays = Math.floor(serial - 25569)
  const utcValue = utcDays * 86400 * 1000
  return new Date(utcValue)
}

function parseDateCell(value) {
  if (value === undefined || value === null || value === '') return null
  if (value instanceof Date) return value
  if (typeof value === 'number') return excelSerialToDate(value)
  // Try parsing as string
  const d = new Date(value)
  if (!isNaN(d.getTime())) return d
  return null
}

function parseMonthCell(value) {
  if (!value) return null
  if (value instanceof Date) return new Date(value.getFullYear(), value.getMonth(), 1)
  if (typeof value === 'number') {
    const d = excelSerialToDate(value)
    return d ? new Date(d.getFullYear(), d.getMonth(), 1) : null
  }
  // String like "2026-04", "Apr 2026", "April 2026", "04/2026"
  const s = String(value).trim()
  const ymMatch = s.match(/^(\d{4})[-/](\d{1,2})$/)
  if (ymMatch) return new Date(parseInt(ymMatch[1], 10), parseInt(ymMatch[2], 10) - 1, 1)
  const myMatch = s.match(/^(\d{1,2})[-/](\d{4})$/)
  if (myMatch) return new Date(parseInt(myMatch[2], 10), parseInt(myMatch[1], 10) - 1, 1)
  const d = new Date(s)
  if (!isNaN(d.getTime())) return new Date(d.getFullYear(), d.getMonth(), 1)
  return null
}

// POST /api/gst-filings/import — multipart form-data: file (xlsx), filingType
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (user.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const formData = await req.formData()
    const file = formData.get('file')
    const filingType = formData.get('filingType')

    if (!file || !filingType) {
      return NextResponse.json({ error: 'file and filingType are required' }, { status: 400 })
    }
    if (!ALLOWED_TYPES.includes(filingType)) {
      return NextResponse.json({ error: 'Invalid filingType' }, { status: 400 })
    }

    const XLSX = await import('xlsx')
    const buffer = Buffer.from(await file.arrayBuffer())
    const wb = XLSX.read(buffer, { type: 'buffer', cellDates: true })
    const firstSheet = wb.SheetNames[0]
    if (!firstSheet) return NextResponse.json({ error: 'Workbook has no sheets' }, { status: 400 })

    const sheet = wb.Sheets[firstSheet]
    const rows = XLSX.utils.sheet_to_json(sheet, { defval: null, raw: true })

    if (rows.length === 0) return NextResponse.json({ error: 'Sheet is empty' }, { status: 400 })

    // Map header keys → canonical names
    const sample = rows[0]
    const headerMap = {}
    for (const key of Object.keys(sample)) {
      const canonical = normalizeHeader(key)
      if (canonical) headerMap[key] = canonical
    }

    if (!Object.values(headerMap).includes('clientName')) {
      return NextResponse.json({
        error: 'Sheet must have a "Client Name" column. Recognized headers: Client Name, Firm Name, GST No, Mobile, Month, Due Date, Status, Date',
      }, { status: 400 })
    }

    const errors = []
    const validRows = []

    rows.forEach((row, idx) => {
      const norm = {}
      for (const [k, v] of Object.entries(row)) {
        const canonical = headerMap[k]
        if (canonical) norm[canonical] = v
      }

      if (!norm.clientName || String(norm.clientName).trim() === '') {
        errors.push({ row: idx + 2, error: 'Missing Client Name' })
        return
      }

      const monthDate = parseMonthCell(norm.month)
      if (!monthDate) {
        errors.push({ row: idx + 2, error: 'Invalid or missing Month' })
        return
      }

      const dueDate = parseDateCell(norm.dueDate)
      if (!dueDate) {
        errors.push({ row: idx + 2, error: 'Invalid or missing Due Date' })
        return
      }

      let status = String(norm.status || 'PENDING').toUpperCase().trim()
      if (!['PENDING', 'FILED', 'OVERDUE', 'SKIPPED'].includes(status)) status = 'PENDING'

      validRows.push({
        filingType,
        clientName: String(norm.clientName).trim(),
        firmName: norm.firmName ? String(norm.firmName).trim() : null,
        gstNo: norm.gstNo ? String(norm.gstNo).trim() : null,
        mobileNo: norm.mobileNo ? String(norm.mobileNo).trim() : null,
        month: monthDate,
        dueDate,
        status,
        filedDate: parseDateCell(norm.filedDate),
        notes: norm.notes ? String(norm.notes).trim() : null,
      })
    })

    if (validRows.length === 0) {
      return NextResponse.json({
        error: 'No valid rows found in the sheet',
        errors,
      }, { status: 400 })
    }

    const result = await prisma.gstFilingEntry.createMany({ data: validRows })

    return NextResponse.json({
      imported: result.count,
      skipped: errors.length,
      errors: errors.slice(0, 20),
    }, { status: 201 })
  } catch (err) {
    console.error('POST /api/gst-filings/import error:', err)
    return NextResponse.json({ error: 'Server error: ' + err.message }, { status: 500 })
  }
}
