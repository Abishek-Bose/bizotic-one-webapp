/**
 * Masters India (AutoTax) — GST common API client
 *
 * Endpoints wrapped here:
 *   1. POST /oauth/access_token         → login, returns bearer token (expires_in seconds)
 *   2. GET  /commonapis/trackReturns    → list filed returns for a GSTIN + FY
 *   3. GET  /commonapis/searchgstin     → taxpayer details for a GSTIN
 *
 * The access_token is cached in module memory until ~60s before expiry so we
 * don't re-login on every sync request.
 *
 * ENV VARS expected:
 *   MASTERSINDIA_BASE_URL       default https://commonapi.mastersindia.co
 *   MASTERSINDIA_USERNAME
 *   MASTERSINDIA_PASSWORD
 *   MASTERSINDIA_CLIENT_ID
 *   MASTERSINDIA_CLIENT_SECRET
 */

import { consumeGstCredit } from '@/lib/plans'

const BASE_URL = process.env.MASTERSINDIA_BASE_URL || 'https://commonapi.mastersindia.co'

// Meter one GST notice-fetch call when a billing context is supplied. No-op for
// callers that don't pass `meter` (kept backwards-compatible). Never throws —
// metering must not break the underlying GST lookup.
async function meterCall(meter, endpoint, gstin) {
  if (!meter?.organizationId) return
  try {
    await consumeGstCredit(meter.organizationId, { userId: meter.userId, endpoint, gstin })
  } catch (e) {
    console.error('GST credit metering failed (non-fatal):', e)
  }
}

let tokenCache = { token: null, expiresAt: 0 }

function requireEnv() {
  const missing = ['MASTERSINDIA_USERNAME', 'MASTERSINDIA_PASSWORD', 'MASTERSINDIA_CLIENT_ID', 'MASTERSINDIA_CLIENT_SECRET']
    .filter(k => !process.env[k])
  if (missing.length) {
    const err = new Error(`Masters India env vars missing: ${missing.join(', ')}`)
    err.code = 'MASTERSINDIA_CONFIG'
    throw err
  }
}

async function fetchAccessToken() {
  requireEnv()
  const payload = {
    username: process.env.MASTERSINDIA_USERNAME,
    password: process.env.MASTERSINDIA_PASSWORD,
    client_id: process.env.MASTERSINDIA_CLIENT_ID,
    client_secret: process.env.MASTERSINDIA_CLIENT_SECRET,
    grant_type: 'password',
  }
  const res = await fetch(`${BASE_URL}/oauth/access_token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const raw = await res.text()
  let json
  try { json = raw ? JSON.parse(raw) : {} } catch { json = { _raw: raw } }

  if (!res.ok) {
    const err = new Error(`Masters India auth failed (${res.status}): ${raw.slice(0, 300)}`)
    err.code = 'MASTERSINDIA_AUTH'
    throw err
  }

  // Some Masters India endpoints wrap responses as { error: true, message: ... } on HTTP 200.
  // Also tolerate token nested under `data` or `result`.
  const token = json.access_token || json?.data?.access_token || json?.result?.access_token
  if (!token) {
    const apiMsg = json.message || json.error_description || json.error || raw.slice(0, 300) || 'empty body'
    const err = new Error(`Masters India auth: ${apiMsg}`)
    err.code = 'MASTERSINDIA_AUTH'
    console.error('[mastersIndia] auth response body:', raw)
    throw err
  }
  const expiresIn = Number(json.expires_in || json?.data?.expires_in || json?.result?.expires_in) || 14400
  tokenCache = { token, expiresAt: Date.now() + expiresIn * 1000 - 60_000 }
  return tokenCache.token
}

async function getAccessToken() {
  if (tokenCache.token && Date.now() < tokenCache.expiresAt) return tokenCache.token
  return fetchAccessToken()
}

// GET a Masters India commonapis endpoint with bearer-token auth and a single
// 401-retry. Returns the parsed `data` payload (string-encoded JSON is decoded).
async function commonApiGet(path, opName) {
  let token = await getAccessToken()
  const call = async (bearer) => fetch(`${BASE_URL}${path}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${bearer}`,
      'client_id': process.env.MASTERSINDIA_CLIENT_ID,
    },
  })

  let res = await call(token)
  if (res.status === 401) {
    tokenCache = { token: null, expiresAt: 0 }
    token = await fetchAccessToken()
    res = await call(token)
  }
  if (!res.ok) {
    const body = await res.text().catch(() => '')
    const err = new Error(`${opName} failed (${res.status}): ${body.slice(0, 200)}`)
    err.code = 'MASTERSINDIA_API'
    throw err
  }
  const json = await res.json()
  if (json.error) {
    // Two shapes show up in practice:
    //   1. Flat:   { error: true, message: "...", code: 3004 }
    //   2. Nested: { error: true, data: { status_cd: "0",
    //                error: { message: "...", error_cd: "RET13510" } }, code: 5004 }
    const nestedErr = json?.data?.error || null
    const nestedCode = nestedErr?.error_cd || null
    const msg = nestedErr?.message || json.message || JSON.stringify(json).slice(0, 200)
    const err = new Error(msg)
    err.code = 'MASTERSINDIA_API'
    err.apiCode = json.code ?? null
    err.gstnCode = nestedCode
    // 3004 = subscription does not include this API on Masters India
    if (json.code === 3004 || /subscription/i.test(msg)) {
      err.code = 'MASTERSINDIA_NOT_SUBSCRIBED'
    }
    // RET13510 = GSTN has no records for the given GSTIN + FY (or related "no record" codes)
    if (nestedCode === 'RET13510' || /no\s*record/i.test(msg)) {
      err.code = 'MASTERSINDIA_NO_RECORDS'
    }
    throw err
  }
  let data = json.data
  if (typeof data === 'string') {
    try { data = JSON.parse(data) } catch { data = {} }
  }
  return data
}

/**
 * Fetch filed returns for a GSTIN and financial year.
 *
 * @param {string} gstin  e.g. "12GSPTN0792G1Z2"
 * @param {string} fy     e.g. "2024-25"
 * @returns {Promise<Array<{rtntype:string, ret_prd:string, dof:string, arn:string, status:string, mof:string, valid:string}>>}
 */
export async function trackReturns(gstin, fy, meter) {
  if (!gstin) throw new Error('gstin required')
  if (!fy) throw new Error('fy required')
  let data
  try {
    data = await commonApiGet(
      `/commonapis/trackReturns?gstin=${encodeURIComponent(gstin)}&fy=${encodeURIComponent(fy)}`,
      'trackReturns',
    )
  } catch (err) {
    // GSTN's "no record" response is a normal empty result, not a failure.
    if (err.code === 'MASTERSINDIA_NO_RECORDS') {
      await meterCall(meter, 'trackReturns', gstin)
      return []
    }
    throw err
  }
  await meterCall(meter, 'trackReturns', gstin)
  return Array.isArray(data?.EFiledlist) ? data.EFiledlist : []
}

/**
 * Look up taxpayer details for a GSTIN.
 *
 * @param {string} gstin
 * @returns {Promise<{
 *   gstin:string, lgnm:string, sts:string, dty:string, ctb:string,
 *   rgdt:string, cxdt:string, stj:string, ctj:string
 * } | null>}
 *
 * Fields (per Masters India spec):
 *   lgnm — Legal Name
 *   sts  — Status (e.g. "Active")
 *   dty  — Taxpayer Type ("Regular" / "Composition" / ...)
 *   ctb  — Constitution of Business (e.g. "Public Limited Company")
 *   rgdt — Registration Date (DD/MM/YYYY)
 *   cxdt — Cancellation Date (DD/MM/YYYY, may be empty)
 *   stj  — State Jurisdiction
 *   ctj  — Central Jurisdiction
 */
export async function searchGstin(gstin, meter) {
  if (!gstin) throw new Error('gstin required')
  let data
  try {
    data = await commonApiGet(
      `/commonapis/searchgstin?gstin=${encodeURIComponent(gstin)}`,
      'searchGstin',
    )
  } catch (err) {
    // "No record" → caller should see a 404, not a 502.
    if (err.code === 'MASTERSINDIA_NO_RECORDS') {
      await meterCall(meter, 'searchGstin', gstin)
      return null
    }
    throw err
  }
  await meterCall(meter, 'searchGstin', gstin)
  // Response `data` is a taxpayer object directly; guard against empty/error shapes.
  return data && typeof data === 'object' && data.gstin ? data : null
}

/** Parse "MMYYYY" (e.g. "012018") → Date (first of that month, local time). */
export function parseRetPrd(retPrd) {
  if (!retPrd || retPrd.length !== 6) return null
  const mm = parseInt(retPrd.slice(0, 2), 10)
  const yyyy = parseInt(retPrd.slice(2), 10)
  if (!mm || !yyyy) return null
  return new Date(yyyy, mm - 1, 1)
}

/** Parse "DD-MM-YYYY" (e.g. "02-03-2018") → Date. */
export function parseDof(dof) {
  if (!dof) return null
  const [dd, mm, yyyy] = dof.split('-').map(Number)
  if (!dd || !mm || !yyyy) return null
  return new Date(yyyy, mm - 1, dd)
}

/**
 * Map Masters India rtntype → our GstFilingType enum.
 * Returns null for types we don't track (e.g. GSTR2 deprecated).
 *
 * Note: the portal API does not distinguish between monthly GSTR1/GSTR3B and
 * their QRMP variants. Callers that have an existing entry should prefer to
 * match on the entry's recorded filingType rather than this mapping.
 */
export function mapRtnTypeToFilingType(rtntype) {
  switch ((rtntype || '').toUpperCase()) {
    case 'GSTR1':  return 'GSTR1'
    case 'GSTR3B': return 'GSTR3B'
    case 'GSTR9':  return 'GSTR9'
    case 'GSTR9C': return 'GSTR9C'
    case 'CMP08':
    case 'GSTR4':  return 'GST_COMPOSITION'
    default:       return null
  }
}
