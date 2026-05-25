import prisma from '@/lib/prisma'

/**
 * Prefix map by document type.
 */
const PREFIXES = {
  SALE_INVOICE: 'BZ',
  ESTIMATE: 'EST',
  PROFORMA: 'PI',
  CREDIT_NOTE: 'CN',
  DELIVERY_CHALLAN: 'DC',
  SALE_ORDER: 'SO',
}

/**
 * Get the Indian financial year string for a given date.
 * Financial year runs April to March.
 * e.g. Jan 2026 → "25-26", July 2026 → "26-27"
 */
function getFinancialYear(date = new Date()) {
  const month = date.getMonth() // 0-indexed
  const year = date.getFullYear()

  const startYear = month >= 3 ? year : year - 1 // April = month 3
  const endYear = startYear + 1

  return `${String(startYear).slice(-2)}-${String(endYear).slice(-2)}`
}

/**
 * Generate the next invoice number for a given document type.
 *
 * Format: PREFIX/FY/NNN  (e.g. BZ/25-26/001)
 *
 * @param {string} documentType - One of the DocumentType enum values
 * @param {object} [db] - Org-scoped Prisma client (forOrg). Falls back to the
 *   raw client only for callers that have no tenant context.
 * @returns {Promise<string>} The next invoice number
 */
export async function generateInvoiceNumber(documentType = 'SALE_INVOICE', db = prisma) {
  const prefix = PREFIXES[documentType] || 'BZ'
  const fy = getFinancialYear()
  const pattern = `${prefix}/${fy}/`

  // Find the highest existing number with this prefix
  const latest = await db.invoice.findFirst({
    where: {
      invoiceNumber: { startsWith: pattern },
      documentType,
    },
    orderBy: { invoiceNumber: 'desc' },
    select: { invoiceNumber: true },
  })

  let nextNum = 1

  if (latest) {
    const parts = latest.invoiceNumber.split('/')
    const lastNum = parseInt(parts[parts.length - 1], 10)
    if (!isNaN(lastNum)) {
      nextNum = lastNum + 1
    }
  }

  return `${pattern}${String(nextNum).padStart(3, '0')}`
}
