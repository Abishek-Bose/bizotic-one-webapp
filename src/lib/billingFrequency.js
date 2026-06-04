// Single source of truth for recurring auto-billing cadences.
//
// `value` is the canonical interval string stored on RecurringInvoice.interval
// and Item.autoBillFrequencies / Task.billingFrequency. The cron
// (`/api/cron/generate-recurring`) and the recurring API validate against
// these same values. `months` is how far `nextDate` advances each run.
//
// Pure module — safe to import from both client components and server code.

export const BILLING_FREQUENCIES = [
  { value: 'monthly', label: 'Monthly', months: 1 },
  { value: 'quarterly', label: 'Quarterly', months: 3 },
  { value: 'half_yearly', label: 'Half-yearly', months: 6 },
  { value: 'yearly', label: 'Annually', months: 12 },
]

export const BILLING_FREQUENCY_VALUES = BILLING_FREQUENCIES.map(f => f.value)

export const BILLING_FREQUENCY_LABEL = Object.fromEntries(
  BILLING_FREQUENCIES.map(f => [f.value, f.label]),
)

export const BILLING_FREQUENCY_MONTHS = Object.fromEntries(
  BILLING_FREQUENCIES.map(f => [f.value, f.months]),
)

// Advance a date by one period of the given frequency. Returns a new Date.
export function advanceByFrequency(fromDate, frequency) {
  const months = BILLING_FREQUENCY_MONTHS[frequency]
  const next = new Date(fromDate)
  if (months) next.setMonth(next.getMonth() + months)
  return next
}

// Clamp a configured billing day to the safe 1-28 range (so it lands in every
// month). Returns null when unset/invalid.
export function normalizeBillingDay(day) {
  const n = parseInt(day, 10)
  if (!Number.isFinite(n) || n < 1) return null
  return Math.min(28, n)
}

// Next billing date: advance one period from `fromDate`, then pin the calendar
// day to `billingDay` (e.g. the 1st) when configured. Falls back to a plain
// period advance when no billing day is set. Returns a new Date.
export function nextBillingDate(fromDate, frequency, billingDay) {
  const next = advanceByFrequency(fromDate, frequency)
  const day = normalizeBillingDay(billingDay)
  if (day) next.setDate(day)
  return next
}
