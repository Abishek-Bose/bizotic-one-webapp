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

// ─────────────────────────────────────────────────────
// Date formatters — always Asia/Kolkata
// ─────────────────────────────────────────────────────

const IST_OPTS_LONG = { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }
const IST_OPTS_SHORT = { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Kolkata' }
const IST_OPTS_TIME = { hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' }
const IST_OPTS_DATETIME = {
  day: '2-digit', month: 'short', year: 'numeric',
  hour: '2-digit', minute: '2-digit', hour12: true,
  timeZone: 'Asia/Kolkata',
}

/**
 * Format a date as "06 May 2026" in IST. The fallback is consistent across
 * the codebase — pass anything falsy and you get "—" instead of the JS
 * "Invalid Date" string.
 */
export function formatINDate(value) {
  if (!value) return '—'
  const d = value instanceof Date ? value : new Date(value)
  if (isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-IN', IST_OPTS_LONG)
}

/** Numeric "06/05/2026" form for tight columns. */
export function formatINDateShort(value) {
  if (!value) return '—'
  const d = value instanceof Date ? value : new Date(value)
  if (isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-IN', IST_OPTS_SHORT)
}

/** "10:42 AM" in IST. */
export function formatINTime(value) {
  if (!value) return '—'
  const d = value instanceof Date ? value : new Date(value)
  if (isNaN(d.getTime())) return '—'
  return d.toLocaleTimeString('en-IN', IST_OPTS_TIME)
}

/** "06 May 2026, 10:42 AM" in IST. */
export function formatINDateTime(value) {
  if (!value) return '—'
  const d = value instanceof Date ? value : new Date(value)
  if (isNaN(d.getTime())) return '—'
  return d.toLocaleString('en-IN', IST_OPTS_DATETIME)
}
