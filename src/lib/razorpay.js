// Razorpay integration via the REST API (no SDK dependency). Uses Basic auth
// with key id/secret; webhook authenticity is verified with HMAC-SHA256 over
// the raw request body.
import crypto from 'crypto'

const KEY_ID = process.env.RAZORPAY_KEY_ID
const KEY_SECRET = process.env.RAZORPAY_KEY_SECRET
const WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET
const BASE = 'https://api.razorpay.com/v1'

export function isRazorpayConfigured() {
  return Boolean(KEY_ID && KEY_SECRET)
}

export function getKeyId() {
  return KEY_ID
}

function authHeader() {
  const token = Buffer.from(`${KEY_ID}:${KEY_SECRET}`).toString('base64')
  return `Basic ${token}`
}

async function rzp(path, { method = 'GET', body } = {}) {
  if (!isRazorpayConfigured()) {
    throw new Error('Razorpay is not configured (set RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET)')
  }
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { Authorization: authHeader(), 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const msg = data?.error?.description || `Razorpay ${method} ${path} failed (${res.status})`
    throw new Error(msg)
  }
  return data
}

// Create a Razorpay plan (period: 'monthly' | 'yearly'). Returns its id.
export async function createRazorpayPlan({ period, amount, currency = 'INR', name }) {
  const data = await rzp('/plans', {
    method: 'POST',
    body: {
      period,
      interval: 1,
      item: { name, amount, currency },
    },
  })
  return data.id
}

// Create a subscription against a razorpay plan id. total_count is the number
// of billing cycles to charge (large number ≈ until cancelled).
export async function createRazorpaySubscription({ planId, totalCount = 120, notes = {} }) {
  return rzp('/subscriptions', {
    method: 'POST',
    body: { plan_id: planId, total_count: totalCount, customer_notify: 1, notes },
  })
}

// Create a Razorpay Payment Link for a one-off invoice payment. amount is in
// paise. Returns the link object (incl. short_url). notes carry our invoiceId
// so the webhook can attribute the payment.
export async function createRazorpayPaymentLink({ amount, currency = 'INR', description, customer = {}, notes = {} }) {
  return rzp('/payment_links', {
    method: 'POST',
    body: {
      amount,
      currency,
      description: description || 'Invoice payment',
      customer: { name: customer.name || undefined, email: customer.email || undefined, contact: customer.contact || undefined },
      notify: { sms: false, email: Boolean(customer.email) },
      reminder_enable: false,
      notes,
    },
  })
}

// Verify a webhook signature against the raw (unparsed) request body.
export function verifyWebhookSignature(rawBody, signature) {
  if (!WEBHOOK_SECRET || !signature) return false
  const expected = crypto.createHmac('sha256', WEBHOOK_SECRET).update(rawBody).digest('hex')
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature))
  } catch {
    return false
  }
}
