/**
 * Calculate tax for a single line item.
 *
 * Order: gross (rate × qty) → discount → taxable → GST
 *
 * @param {Object} params
 * @param {number} params.rate            Price per unit
 * @param {number} params.qty             Quantity
 * @param {number} params.taxPercent      Tax rate (e.g. 18 for 18%)
 * @param {boolean} params.priceWithTax   Whether rate already includes tax
 * @param {string} params.gstType         'CGST_SGST' | 'IGST' | 'EXEMPT'
 * @param {number} params.discountPercent Optional % discount
 * @param {number} params.discountAmount  Optional flat discount (overrides %)
 * @returns {{ gross, discount, taxableAmount, cgst, sgst, igst, total }}
 */
export function calcItemTax({
  rate,
  qty,
  taxPercent,
  priceWithTax = false,
  gstType = 'CGST_SGST',
  discountPercent = 0,
  discountAmount = 0,
}) {
  const gross = round(rate * qty)

  // Resolve discount: explicit amount wins over percent
  let discount = 0
  if (discountAmount > 0) {
    discount = round(discountAmount)
  } else if (discountPercent > 0) {
    discount = round(gross * (discountPercent / 100))
  }
  if (discount > gross) discount = gross

  const lineAmount = round(gross - discount)

  if (gstType === 'EXEMPT' || !taxPercent) {
    return { gross, discount, taxableAmount: lineAmount, cgst: 0, sgst: 0, igst: 0, total: lineAmount }
  }

  let taxableAmount, taxAmount
  if (priceWithTax) {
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
    cgst = round(taxAmount / 2)
    sgst = round(taxAmount - cgst)
  }

  const total = round(taxableAmount + taxAmount)
  return { gross, discount, taxableAmount, cgst, sgst, igst, total }
}

/**
 * Calculate invoice totals from an array of line items.
 *
 * @param {Array}   lineItems
 * @param {string}  gstType
 * @param {boolean} applyRoundOff
 * @returns totals + per-line breakdown
 */
export function calcInvoiceTotals(lineItems, gstType = 'CGST_SGST', applyRoundOff = false) {
  let subtotal = 0
  let discountTotal = 0
  let totalCgst = 0
  let totalSgst = 0
  let totalIgst = 0

  const itemDetails = lineItems.map(item => {
    const calc = calcItemTax({
      rate: item.rate,
      qty: item.qty,
      taxPercent: item.taxPercent || 0,
      priceWithTax: item.priceWithTax || false,
      discountPercent: item.discountPercent || 0,
      discountAmount: item.discountAmount || 0,
      gstType,
    })

    subtotal += calc.taxableAmount
    discountTotal += calc.discount
    totalCgst += calc.cgst
    totalSgst += calc.sgst
    totalIgst += calc.igst

    return { ...item, ...calc }
  })

  subtotal = round(subtotal)
  discountTotal = round(discountTotal)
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

  return {
    subtotal,
    discountTotal,
    totalCgst,
    totalSgst,
    totalIgst,
    totalGst,
    roundOff,
    grandTotal,
    itemDetails,
  }
}

function round(n) {
  return Math.round(n * 100) / 100
}
