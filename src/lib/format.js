// Formatting helpers used across the UI. All amounts are INR; the symbol
// renders as ₹ on screen. PDF templates may continue to use "Rs." where a
// Devanagari-capable font isn't bundled.

/**
 * Format an amount as Indian Rupees with the ₹ symbol and Indian digit
 * grouping (1,23,456.78). Pass `null` / `undefined` and you'll get "₹0".
 *
 * @param {number|string|null|undefined} value
 * @param {object} [opts]
 * @param {boolean} [opts.symbol=true]      include the leading ₹
 * @param {number} [opts.minimumFractionDigits=2]
 * @param {number} [opts.maximumFractionDigits=2]
 */
export function formatINR(value, opts = {}) {
  const {
    symbol = true,
    minimumFractionDigits = 2,
    maximumFractionDigits = 2,
  } = opts
  const n = Number(value)
  if (!Number.isFinite(n)) return symbol ? '₹0.00' : '0.00'
  const formatted = n.toLocaleString('en-IN', {
    minimumFractionDigits,
    maximumFractionDigits,
  })
  return symbol ? `₹${formatted}` : formatted
}

/**
 * Compact INR formatter for tight spaces — drops the decimal when the
 * value is a whole number.
 */
export function formatINRCompact(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return '₹0'
  if (Number.isInteger(n)) {
    return `₹${n.toLocaleString('en-IN')}`
  }
  return formatINR(n)
}
