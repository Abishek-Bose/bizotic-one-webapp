/**
 * Calculate tax for a single line item.
 *
 * @param {Object} params
 * @param {number} params.rate - Price per unit
 * @param {number} params.qty - Quantity
 * @param {number} params.taxPercent - Tax rate (e.g. 18 for 18%)
 * @param {boolean} params.priceWithTax - Whether rate already includes tax
 * @param {string} params.gstType - 'CGST_SGST' | 'IGST' | 'EXEMPT'
 * @returns {{ taxableAmount: number, cgst: number, sgst: number, igst: number, total: number }}
 */
export function calcItemTax({ rate, qty, taxPercent, priceWithTax = false, gstType = 'CGST_SGST' }) {
  const lineAmount = rate * qty

  let taxableAmount
  let taxAmount

  if (gstType === 'EXEMPT' || taxPercent === 0) {
    return { taxableAmount: lineAmount, cgst: 0, sgst: 0, igst: 0, total: lineAmount }
  }

  if (priceWithTax) {
    // Rate includes tax — extract taxable amount
    taxableAmount = round(lineAmount / (1 + taxPercent / 100))
    taxAmount = round(lineAmount - taxableAmount)
  } else {
    taxableAmount = lineAmount
    taxAmount = round(taxableAmount * taxPercent / 100)
  }

  let cgst = 0, sgst = 0, igst = 0

  if (gstType === 'IGST') {
    igst = taxAmount
  } else {
    // CGST_SGST — split equally
    cgst = round(taxAmount / 2)
    sgst = round(taxAmount - cgst) // avoid rounding mismatch
  }

  const total = round(taxableAmount + taxAmount)

  return { taxableAmount, cgst, sgst, igst, total }
}

/**
 * Calculate invoice totals from an array of line items.
 *
 * @param {Array} lineItems - Each item should have: rate, qty, taxPercent, priceWithTax
 * @param {string} gstType - 'CGST_SGST' | 'IGST' | 'EXEMPT'
 * @param {boolean} applyRoundOff - Whether to round grandTotal to nearest integer
 * @returns {{ subtotal: number, totalCgst: number, totalSgst: number, totalIgst: number, totalGst: number, roundOff: number, grandTotal: number, itemDetails: Array }}
 */
export function calcInvoiceTotals(lineItems, gstType = 'CGST_SGST', applyRoundOff = false) {
  let subtotal = 0
  let totalCgst = 0
  let totalSgst = 0
  let totalIgst = 0

  const itemDetails = lineItems.map(item => {
    const calc = calcItemTax({
      rate: item.rate,
      qty: item.qty,
      taxPercent: item.taxPercent || 0,
      priceWithTax: item.priceWithTax || false,
      gstType,
    })

    subtotal += calc.taxableAmount
    totalCgst += calc.cgst
    totalSgst += calc.sgst
    totalIgst += calc.igst

    return { ...item, ...calc }
  })

  subtotal = round(subtotal)
  totalCgst = round(totalCgst)
  totalSgst = round(totalSgst)
  totalIgst = round(totalIgst)

  const totalGst = round(totalCgst + totalSgst + totalIgst)
  const rawTotal = round(subtotal + totalGst)

  let roundOff = 0
  let grandTotal = rawTotal

  if (applyRoundOff) {
    grandTotal = Math.round(rawTotal)
    roundOff = round(grandTotal - rawTotal)
  }

  return { subtotal, totalCgst, totalSgst, totalIgst, totalGst, roundOff, grandTotal, itemDetails }
}

function round(n) {
  return Math.round(n * 100) / 100
}
