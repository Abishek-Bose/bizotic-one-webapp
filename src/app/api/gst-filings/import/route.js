import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
const ALLOWED_TYPES = ['GSTR1', 'GSTR1_QRMP', 'GSTR3B', 'GSTR3B_QRMP', 'GST_COMPOSITION', 'GSTR9', 'GSTR9C', 'TDS_GST']

// A GSTIN is either Regular OR QRMP for a given period — never both. These
// pairs collapse into the same dedup bucket so the import won't create
// (Regular, QRMP) twins for the same gstNo+month.
function variantSiblings(t) {
  if (t === 'GSTR1' || t === 'GSTR1_QRMP') return ['GSTR1', 'GSTR1_QRMP']
  if (t === 'GSTR3B' || t === 'GSTR3B_QRMP') return ['GSTR3B', 'GSTR3B_QRMP']
  return [t]
}

function baseFilingType(t) {
  return typeof t === 'string' ? t.replace(/_QRMP$/, '') : t
}

// Score how much "real" information a parsed row carries — used when two rows
// in the same Excel sheet collapse into the same dedup bucket: the highest
// score wins, with ties broken in favor of the QRMP variant (more specific).
function rowScore(r) {
  let s = 0
  if (r.firmName && r.firmName !== r.clientName) s += 4
  if (r.filedDate) s += 2
  if (r.status === 'FILED') s += 1
  if (r.clientName && r.clientName !== r.gstNo) s += 1
  if (r.mobileNo) s += 1
  if (r.notes) s += 1
  return s
}

// Friendly labels used in the per-section breakdown response.
const SECTION_LABELS = {
  GSTR1: 'GSTR1 Filling',
  GSTR1_QRMP: 'GSTR1 (QRMP)',
  GSTR3B: 'GSTR3B Filling',
  GSTR3B_QRMP: 'GSTR3B (QRMP)',
  GST_COMPOSITION: 'GST Composition Filling',
  GSTR9: 'GSTR9 Filling',
  GSTR9C: 'GSTR9C Filling',
  TDS_GST: 'TDS-GST',
}

// Map possible Excel header variations to canonical field names.
// Supports BOTH the legacy simple template and the real "Return Register" export.
const HEADER_ALIASES = {
  // client/firm
  'client name': 'clientName',
  'client': 'clientName',
  'company name': 'clientName',
  'company': 'clientName',
  'firm name': 'firmName',
  'firm': 'firmName',
  // gst no
  'gst no': 'gstNo',
  'gst no.': 'gstNo',
  'gstin': 'gstNo',
  'gst number': 'gstNo',
  // mobile
  'mobile no': 'mobileNo',
  'mobile no.': 'mobileNo',
  'mobile': 'mobileNo',
  'phone': 'mobileNo',
  // month / period
  'month': 'month',
  'period': 'month',
  'tax period': 'month',
  // due date
  'due date': 'dueDate',
  'duedate': 'dueDate',
  // filed date
  'date': 'filedDate',
  'filed date': 'filedDate',
  'filed on date': 'filedDate',
  'filed on': 'filedDate',
  // status
  'status': 'status',
  // return type (used for routing in multi-section workbooks)
  'return type': 'returnType',
  'return': 'returnType',
  'type': 'returnType',
  // notes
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

// Parse "dd/MM/yyyy" or "dd-MM-yyyy" (Indian format), in addition to ISO and Date objects.
function parseDateCell(value) {
  if (value === undefined || value === null || value === '') return null
  if (value instanceof Date) return value
  if (typeof value === 'number') return excelSerialToDate(value)
  const s = String(value).trim()
  if (!s) return null
  // dd/MM/yyyy or dd-MM-yyyy
  const dmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/)
  if (dmy) {
    const dd = parseInt(dmy[1], 10)
    const mm = parseInt(dmy[2], 10)
    let yyyy = parseInt(dmy[3], 10)
    if (yyyy < 100) yyyy += 2000
    return new Date(yyyy, mm - 1, dd)
  }
  const d = new Date(s)
  if (!isNaN(d.getTime())) return d
  return null
}

const MONTH_NAMES = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
}

// Parses period strings like "Mar/2026", "March 2026", "2026-03", "03/2026", or a Date.
function parseMonthCell(value) {
  if (!value) return null
  if (value instanceof Date) return new Date(value.getFullYear(), value.getMonth(), 1)
  if (typeof value === 'number') {
    const d = excelSerialToDate(value)
    return d ? new Date(d.getFullYear(), d.getMonth(), 1) : null
  }
  const s = String(value).trim()
  // "Mar/2026" or "March/2026" or "Mar 2026"
  const named = s.match(/^([A-Za-z]+)[\s\/\-]+(\d{4})$/)
  if (named) {
    const mIdx = MONTH_NAMES[named[1].toLowerCase()]
    if (mIdx !== undefined) return new Date(parseInt(named[2], 10), mIdx, 1)
  }
  // "2026-03" / "2026/03"
  const ymMatch = s.match(/^(\d{4})[-\/](\d{1,2})$/)
  if (ymMatch) return new Date(parseInt(ymMatch[1], 10), parseInt(ymMatch[2], 10) - 1, 1)
  // "03/2026" / "03-2026"
  const myMatch = s.match(/^(\d{1,2})[-\/](\d{4})$/)
  if (myMatch) return new Date(parseInt(myMatch[2], 10), parseInt(myMatch[1], 10) - 1, 1)
  const d = new Date(s)
  if (!isNaN(d.getTime())) return new Date(d.getFullYear(), d.getMonth(), 1)
  return null
}

// Sheet name → default status. Falls back to PENDING.
function statusFromSheetName(name) {
  const n = String(name || '').toLowerCase()
  if (n.includes('filed')) return 'FILED'
  if (n.includes('overdue')) return 'OVERDUE'
  if (n.includes('due')) return 'PENDING'
  return null
}

// Resolve a row's "Return Type" cell to the canonical filingType enum value, or null
// if it doesn't map to any supported section. This is what enables one import to fan
// out across all GST sections automatically.
function resolveFilingType(returnType) {
  if (!returnType) return null
  const rt = String(returnType).toUpperCase().replace(/[\s_\-]/g, '')
  if (rt === 'GSTR1' || rt === 'GSTR1IFF') return 'GSTR1'
  if (rt === 'GSTR1QRMP') return 'GSTR1_QRMP'
  if (rt === 'GSTR3B') return 'GSTR3B'
  if (rt === 'GSTR3BQRMP') return 'GSTR3B_QRMP'
  if (rt === 'CMP08' || rt === 'GSTR4' || rt === 'GSTRCMP08') return 'GST_COMPOSITION'
  if (rt === 'GSTR9') return 'GSTR9'
  if (rt === 'GSTR9C') return 'GSTR9C'
  return null
}

// Default due-date conventions per filing type, given the period (month).
// Used when the source row has no Due Date (e.g. Filed Returns sheet).
function defaultDueDate(filingType, monthDate) {
  if (!monthDate) return null
  // GSTR9 / GSTR9C are annual returns — due 31 December of the following FY.
  // For period falling in FY (Apr–Mar), due date is 31 Dec of the next calendar year
  // after the FY ends. e.g. period in FY 2025-26 (Apr 2025 – Mar 2026) → due 31 Dec 2026.
  if (filingType === 'GSTR9' || filingType === 'GSTR9C') {
    const y = monthDate.getFullYear()
    const m = monthDate.getMonth() // 0-11
    // FY ends in March; if month is Jan-Mar, FY end year = current year, else = next year.
    const fyEndYear = m <= 2 ? y : y + 1
    return new Date(fyEndYear, 11, 31) // 31 December of FY-end year
  }
  const next = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1)
  let day = 20
  if (filingType === 'GSTR1') day = 11
  else if (filingType === 'GSTR1_QRMP') day = 13
  else if (filingType === 'GSTR3B') day = 20
  else if (filingType === 'GSTR3B_QRMP') day = 22
  else if (filingType === 'GST_COMPOSITION') day = 18
  return new Date(next.getFullYear(), next.getMonth(), day)
}

// Find the header row inside a raw 2D array (first row containing >= 3 known headers).
// Returns { headerRowIdx, headerMap } or null.
function detectHeaderRow(rows) {
  for (let i = 0; i < Math.min(rows.length, 15); i++) {
    const row = rows[i] || []
    const map = {}
    let hits = 0
    row.forEach((cell, col) => {
      const canonical = normalizeHeader(cell)
      if (canonical) {
        map[col] = canonical
        hits++
      }
    })
    if (hits >= 3 && Object.values(map).includes('clientName')) {
      return { headerRowIdx: i, headerMap: map }
    }
  }
  return null
}

// POST /api/gst-filings/import — multipart form-data: file (xlsx), filingType
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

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
    if (!wb.SheetNames.length) {
      return NextResponse.json({ error: 'Workbook has no sheets' }, { status: 400 })
    }

    const errors = []
    const validRows = []
    let totalConsidered = 0
    const returnTypesFound = new Set()      // distinct Return Type strings seen
    const unsupportedTypes = new Set()      // types that don't map to any section

    for (const sheetName of wb.SheetNames) {
      const sheet = wb.Sheets[sheetName]
      const rawRows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: null, raw: false })
      if (!rawRows.length) continue

      const detected = detectHeaderRow(rawRows)
      if (!detected) {
        // Sheet has no recognisable header — skip silently (lets the workbook contain
        // unrelated tabs without aborting the whole import).
        continue
      }
      const { headerRowIdx, headerMap } = detected
      const sheetStatus = statusFromSheetName(sheetName)

      for (let r = headerRowIdx + 1; r < rawRows.length; r++) {
        const row = rawRows[r] || []
        // Skip blank rows
        if (row.every(c => c === null || c === undefined || String(c).trim() === '')) continue

        const norm = {}
        for (const [colIdx, canonical] of Object.entries(headerMap)) {
          norm[canonical] = row[colIdx]
        }
        totalConsidered++

        if (norm.returnType) {
          const t = String(norm.returnType).trim()
          if (t) returnTypesFound.add(t)
        }

        // Decide where this row belongs:
        //   1. If the sheet has a Return Type column → resolve to a filingType.
        //   2. Otherwise (legacy template) → fall back to the section the user clicked from.
        let rowFilingType
        if (norm.returnType) {
          rowFilingType = resolveFilingType(norm.returnType)
          if (!rowFilingType) {
            // Unsupported (e.g. GSTR9 / GSTR9C) — track for the summary, then skip.
            unsupportedTypes.add(String(norm.returnType).trim())
            continue
          }
        } else {
          rowFilingType = filingType
        }

        if (!norm.clientName || String(norm.clientName).trim() === '') {
          errors.push({ row: r + 1, sheet: sheetName, error: 'Missing Client/Company Name' })
          continue
        }

        const monthDate = parseMonthCell(norm.month)
        if (!monthDate) {
          errors.push({ row: r + 1, sheet: sheetName, error: 'Invalid or missing Month/Period' })
          continue
        }

        let dueDate = parseDateCell(norm.dueDate)
        const filedDate = parseDateCell(norm.filedDate)

        // Filed Returns sheet has only "Filed On Date" — derive a sensible due date
        // using the resolved filing-type's convention.
        if (!dueDate) dueDate = defaultDueDate(rowFilingType, monthDate)
        if (!dueDate) {
          errors.push({ row: r + 1, sheet: sheetName, error: 'Cannot determine Due Date' })
          continue
        }

        // Status priority: explicit cell > sheet name > default PENDING.
        let status = norm.status ? String(norm.status).toUpperCase().trim() : (sheetStatus || 'PENDING')
        if (!['PENDING', 'FILED', 'OVERDUE', 'SKIPPED'].includes(status)) status = 'PENDING'

        validRows.push({
          filingType: rowFilingType,
          clientName: String(norm.clientName).trim(),
          firmName: norm.firmName ? String(norm.firmName).trim() : String(norm.clientName).trim(),
          gstNo: norm.gstNo ? String(norm.gstNo).trim() : null,
          mobileNo: norm.mobileNo ? String(norm.mobileNo).trim() : null,
          month: monthDate,
          dueDate,
          status,
          filedDate: filedDate || (status === 'FILED' ? new Date() : null),
          notes: norm.notes ? String(norm.notes).trim() : null,
        })
      }
    }

    if (validRows.length === 0) {
      let message
      if (totalConsidered === 0) {
        message = 'No recognisable data rows found. Make sure the sheet has a header row with columns like Company Name, GSTIN, Period, Due Date.'
      } else if (unsupportedTypes.size > 0 && returnTypesFound.size === unsupportedTypes.size) {
        message =
          `Found ${totalConsidered} rows but none of their Return Types are supported yet. ` +
          `Unsupported in this app: ${[...unsupportedTypes].join(', ')}. ` +
          `Supported sections: GSTR1, GSTR1 (QRMP), GSTR3B, GSTR3B (QRMP), GST Composition.`
      } else {
        message = `No valid rows could be imported. Check the validation errors below.`
      }
      return NextResponse.json({
        error: message,
        returnTypesFound: [...returnTypesFound],
        unsupportedTypes: [...unsupportedTypes],
        errors: errors.slice(0, 20),
      }, { status: 400 })
    }

    // 1) Within-file dedup — collapse rows that share gstNo+base type+month.
    //    Rows missing gstNo skip dedup (clientName is too fuzzy to key on).
    const dedupBuckets = new Map() // key → array of rows
    const noKeyRows = []           // rows that can't participate in dedup
    for (const row of validRows) {
      if (!row.gstNo) { noKeyRows.push(row); continue }
      const key = `${row.gstNo}|${baseFilingType(row.filingType)}|${row.month.getTime()}`
      const arr = dedupBuckets.get(key) || []
      arr.push(row)
      dedupBuckets.set(key, arr)
    }

    let withinFileDuplicates = 0
    const dedupedRows = [...noKeyRows]
    for (const list of dedupBuckets.values()) {
      if (list.length === 1) { dedupedRows.push(list[0]); continue }
      withinFileDuplicates += list.length - 1
      // Pick the richest row, prefer QRMP on tie.
      const sorted = [...list].sort((a, b) => {
        const ds = rowScore(b) - rowScore(a)
        if (ds !== 0) return ds
        const aQ = a.filingType.endsWith('_QRMP') ? 1 : 0
        const bQ = b.filingType.endsWith('_QRMP') ? 1 : 0
        return bQ - aQ
      })
      const winner = { ...sorted[0] }
      for (const loser of sorted.slice(1)) {
        if (!winner.firmName && loser.firmName) winner.firmName = loser.firmName
        if (!winner.filedDate && loser.filedDate) winner.filedDate = loser.filedDate
        if (!winner.mobileNo && loser.mobileNo) winner.mobileNo = loser.mobileNo
        if (!winner.notes && loser.notes) winner.notes = loser.notes
        if (winner.status !== 'FILED' && loser.status === 'FILED') {
          winner.status = 'FILED'
          if (!winner.filedDate && loser.filedDate) winner.filedDate = loser.filedDate
        }
      }
      dedupedRows.push(winner)
    }

    // 2) DB lookup — fetch existing rows that could collide with anything we're
    //    about to insert. One round-trip instead of N.
    const gstinList = [...new Set(dedupedRows.map(r => r.gstNo).filter(Boolean))]
    const monthList = [...new Set(dedupedRows.map(r => r.month.getTime()))].map(ms => new Date(ms))
    const filingTypeList = [...new Set(dedupedRows.flatMap(r => variantSiblings(r.filingType)))]
    const existingRows = gstinList.length
      ? await prisma.gstFilingEntry.findMany({
          where: {
            gstNo: { in: gstinList },
            filingType: { in: filingTypeList },
            month: { in: monthList },
          },
        })
      : []
    const existingByKey = new Map()
    for (const e of existingRows) {
      const key = `${e.gstNo}|${baseFilingType(e.filingType)}|${e.month.getTime()}`
      existingByKey.set(key, e)
    }

    // 3) Decide per row: insert / update / skip-as-duplicate.
    const toCreate = []
    const toUpdate = []
    let skippedAsDup = 0
    let convertedCount = 0
    for (const r of dedupedRows) {
      if (!r.gstNo) { toCreate.push(r); continue }
      const key = `${r.gstNo}|${baseFilingType(r.filingType)}|${r.month.getTime()}`
      const existing = existingByKey.get(key)
      if (!existing) { toCreate.push(r); continue }

      // Build a patch only for fields the import would meaningfully improve.
      const patch = {}
      if (existing.filingType !== r.filingType) {
        patch.filingType = r.filingType
        patch.dueDate = r.dueDate
        convertedCount++
      }
      if (r.status === 'FILED' && existing.status !== 'FILED') patch.status = 'FILED'
      if (r.filedDate && (!existing.filedDate
          || existing.filedDate.getTime() !== r.filedDate.getTime())) {
        patch.filedDate = r.filedDate
      }
      if (r.firmName && !existing.firmName) patch.firmName = r.firmName
      if (r.clientName && (!existing.clientName || existing.clientName === existing.gstNo)) {
        patch.clientName = r.clientName
      }
      if (r.mobileNo && !existing.mobileNo) patch.mobileNo = r.mobileNo
      if (r.notes && !existing.notes) patch.notes = r.notes

      if (Object.keys(patch).length === 0) { skippedAsDup++; continue }
      toUpdate.push({ id: existing.id, patch })
    }

    // 4) Execute: bulk-create new rows, then update each existing one.
    let createdCount = 0
    if (toCreate.length) {
      const res = await prisma.gstFilingEntry.createMany({ data: toCreate })
      createdCount = res.count
    }
    let updatedCount = 0
    for (const u of toUpdate) {
      await prisma.gstFilingEntry.update({ where: { id: u.id }, data: u.patch })
      updatedCount++
    }

    // Per-section breakdown so the modal can tell the user where rows landed.
    // Counts only the rows the import actually wrote (created OR updated).
    const bySection = {}
    const writtenRows = [
      ...toCreate,
      ...toUpdate.map(u => ({ filingType: u.patch.filingType
        ?? existingRows.find(e => e.id === u.id)?.filingType })),
    ]
    for (const row of writtenRows) {
      if (!row?.filingType) continue
      const label = SECTION_LABELS[row.filingType] || row.filingType
      bySection[label] = (bySection[label] || 0) + 1
    }

    return NextResponse.json({
      imported: createdCount,
      updated: updatedCount,
      converted: convertedCount,
      duplicatesSkipped: skippedAsDup + withinFileDuplicates,
      withinFileDuplicates,
      skipped: errors.length,
      bySection,
      unsupportedTypes: [...unsupportedTypes],
      returnTypesFound: [...returnTypesFound],
      currentSection: filingType,
      errors: errors.slice(0, 20),
    }, { status: 201 })
  } catch (err) {
    console.error('POST /api/gst-filings/import error:', err)
    return NextResponse.json({ error: 'Server error: ' + err.message }, { status: 500 })
  }
}
