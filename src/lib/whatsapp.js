// Provider-agnostic WhatsApp messaging. Mirrors the never-throws contract of
// src/lib/pusher.js: a missing/broken provider must never break the underlying
// action (demo capture, portal invite). When unconfigured it logs and returns a
// soft failure so callers can fall back (e.g. surface the OTP in dev / let
// sales follow up manually).
//
// ENV:
//   WHATSAPP_PROVIDER       e.g. "aisensy" | "gupshup" | "generic" (default: generic)
//   WHATSAPP_API_KEY        provider API key / token
//   WHATSAPP_API_URL        override endpoint (optional; for the generic adapter)
//   WHATSAPP_SOURCE_NUMBER  sender number (where the provider needs it)

const PROVIDER = process.env.WHATSAPP_PROVIDER || 'generic'
const API_KEY = process.env.WHATSAPP_API_KEY
const API_URL = process.env.WHATSAPP_API_URL
const SOURCE = process.env.WHATSAPP_SOURCE_NUMBER

export function isWhatsAppConfigured() {
  return Boolean(API_KEY && (API_URL || PROVIDER !== 'generic'))
}

// Normalise an Indian number to E.164-ish digits (drops spaces, +, leading 0).
function normalisePhone(phone) {
  const digits = String(phone || '').replace(/[^\d]/g, '')
  if (digits.length === 10) return `91${digits}`
  if (digits.startsWith('0') && digits.length === 11) return `91${digits.slice(1)}`
  return digits
}

async function postJson(url, headers, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`WhatsApp ${PROVIDER} send failed (${res.status}): ${text.slice(0, 200)}`)
  }
  return res.json().catch(() => ({}))
}

// Send a free-form text message. Returns { sent: boolean }.
export async function sendWhatsAppMessage(phone, text) {
  const to = normalisePhone(phone)
  if (!to) return { sent: false, reason: 'invalid_phone' }
  if (!isWhatsAppConfigured()) {
    console.warn(`[whatsapp] not configured — skipping message to ${to}`)
    return { sent: false, reason: 'not_configured' }
  }
  try {
    if (PROVIDER === 'aisensy') {
      await postJson('https://backend.aisensy.com/campaign/t1/api/v2', {}, {
        apiKey: API_KEY, campaignName: 'bizotic_notify', destination: to, userName: 'Bizotic', source: SOURCE, message: text,
      })
    } else if (PROVIDER === 'gupshup') {
      await postJson('https://api.gupshup.io/sm/api/v1/msg', { apikey: API_KEY }, {
        channel: 'whatsapp', source: SOURCE, destination: to, message: JSON.stringify({ type: 'text', text }),
      })
    } else {
      // Generic adapter — POST { to, text } to a configured endpoint.
      if (!API_URL) throw new Error('WHATSAPP_API_URL required for generic provider')
      await postJson(API_URL, { Authorization: `Bearer ${API_KEY}` }, { to, text, source: SOURCE })
    }
    return { sent: true }
  } catch (err) {
    console.error('[whatsapp] send error (non-fatal):', err.message)
    return { sent: false, reason: 'error' }
  }
}

// Send an OTP message. Same never-throws contract.
export async function sendWhatsAppOtp(phone, code) {
  return sendWhatsAppMessage(phone, `Your Bizotic verification code is ${code}. It expires in 10 minutes.`)
}
