// Indian-business validation helpers used across forms (client/user/lead).
// Each helper returns null on valid input or a human-readable error string
// to display next to the field. Keep regexes loose enough to accept the
// formats users actually paste in (with spaces, dashes, +91 prefix, etc.)
// but strict enough to flag obvious typos.

const PHONE_DIGITS_RE = /^[0-9]{10}$/

/**
 * Validate an Indian phone number. Accepts:
 *   - 10 digits (`9876543210`)
 *   - 10 digits with +91 prefix (`+91 9876543210`, `+919876543210`)
 *   - 10 digits with leading 0 (`09876543210`)
 *   - Spaces / dashes anywhere
 * Mobile numbers in India start with 6/7/8/9.
 *
 * @returns {string|null} error message or null
 */
export function validatePhone(input, { required = false } = {}) {
  if (!input || !String(input).trim()) {
    return required ? 'Phone is required' : null
  }
  // Strip everything except digits, then drop leading +91 / 91 / 0
  let digits = String(input).replace(/\D/g, '')
  if (digits.startsWith('91') && digits.length === 12) digits = digits.slice(2)
  else if (digits.startsWith('0') && digits.length === 11) digits = digits.slice(1)

  if (!PHONE_DIGITS_RE.test(digits)) {
    return 'Phone must be 10 digits'
  }
  if (!/^[6-9]/.test(digits)) {
    return 'Indian mobile numbers must start with 6, 7, 8, or 9'
  }
  return null
}

// GSTIN: 15 chars, uppercase.
//   - chars 1-2:  state code (2 digits, 01-37 or 97 OIDAR)
//   - chars 3-15: alphanumeric (loose — the textbook breakdown is
//     5 letters + 4 digits + letter + entity code + 'Z' + checksum, but
//     real-world GSTINs do not always match it strictly, so we accept any
//     uppercase alphanumeric here. The checksum digit is not verified.)
const GSTIN_RE = /^[0-9]{2}[A-Z0-9]{13}$/

/**
 * Validate a GSTIN. Returns a specific message per failure mode so the user
 * knows whether to keep typing (wrong length) or fix a character.
 *
 * @returns {string|null} error message or null
 */
export function validateGstin(input, { required = false } = {}) {
  if (!input || !String(input).trim()) {
    return required ? 'GSTIN is required' : null
  }
  const value = String(input).trim().toUpperCase()
  if (value.length !== 15) {
    return `GSTIN must be 15 characters (got ${value.length})`
  }
  if (!GSTIN_RE.test(value)) {
    return 'GSTIN must start with a 2-digit state code and contain only uppercase letters and digits (e.g. 27AAAPL1234C1Z5)'
  }
  // Sanity-check state code is in the known range
  const state = parseInt(value.slice(0, 2), 10)
  if ((state < 1 || state > 37) && state !== 97) {
    return `GSTIN state code "${value.slice(0, 2)}" is not a valid Indian state (01-37 or 97)`
  }
  return null
}

/**
 * Normalise an Indian phone number to bare 10 digits (drops +91 / 91 / 0,
 * spaces, dashes). Returns the original input if it doesn't look like a
 * phone, so we don't silently mangle non-phone strings.
 */
export function normalisePhone(input) {
  if (!input) return ''
  let digits = String(input).replace(/\D/g, '')
  if (digits.startsWith('91') && digits.length === 12) digits = digits.slice(2)
  else if (digits.startsWith('0') && digits.length === 11) digits = digits.slice(1)
  return digits.length === 10 ? digits : String(input).trim()
}

/** Uppercase + trim a GSTIN for storage so lookups are deterministic. */
export function normaliseGstin(input) {
  return input ? String(input).trim().toUpperCase() : ''
}
