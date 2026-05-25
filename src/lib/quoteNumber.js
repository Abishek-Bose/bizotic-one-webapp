import prisma from '@/lib/prisma'

// Sibling to invoiceNumber.js but for NetPriceQuote rows.
// Format: NPQ/<FY>/<NNN>  (e.g. NPQ/25-26/001)

function getFinancialYear(date = new Date()) {
  const month = date.getMonth()
  const year = date.getFullYear()
  const startYear = month >= 3 ? year : year - 1
  const endYear = startYear + 1
  return `${String(startYear).slice(-2)}-${String(endYear).slice(-2)}`
}

export async function generateQuoteNumber(db = prisma) {
  const fy = getFinancialYear()
  const pattern = `NPQ/${fy}/`

  const latest = await db.netPriceQuote.findFirst({
    where: { quoteNumber: { startsWith: pattern } },
    orderBy: { quoteNumber: 'desc' },
    select: { quoteNumber: true },
  })

  let nextNum = 1
  if (latest) {
    const parts = latest.quoteNumber.split('/')
    const lastNum = parseInt(parts[parts.length - 1], 10)
    if (!isNaN(lastNum)) nextNum = lastNum + 1
  }

  return `${pattern}${String(nextNum).padStart(3, '0')}`
}
