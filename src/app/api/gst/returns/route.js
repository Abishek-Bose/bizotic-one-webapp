import { NextResponse } from 'next/server'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
import { trackReturns } from '@/lib/mastersIndia'

const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9][A-Z][0-9A-Z]$/
const FY_RE = /^\d{4}-\d{2}$/

// GET /api/gst/returns?gstin=...&fy=YYYY-YY
// Read-only proxy of Masters India "View and Track Returns" so the GST
// Taxpayer search page can render filing history and compute filing frequency.
export async function GET(req) {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  if (!isAdmin(user) && user.role !== 'bdm') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { searchParams } = new URL(req.url)
  const gstin = (searchParams.get('gstin') || '').trim().toUpperCase()
  const fy = (searchParams.get('fy') || '').trim()
  if (!GSTIN_RE.test(gstin)) {
    return NextResponse.json({ error: 'Invalid GSTIN format' }, { status: 400 })
  }
  if (!FY_RE.test(fy)) {
    return NextResponse.json({ error: 'fy must be in YYYY-YY format (e.g. 2025-26)' }, { status: 400 })
  }

  try {
    const returns = await trackReturns(gstin, fy)
    return NextResponse.json({ gstin, fy, returns })
  } catch (err) {
    if (err.code === 'MASTERSINDIA_NOT_SUBSCRIBED') {
      return NextResponse.json(
        { error: 'Filing history is not included in your Masters India subscription.', code: err.code },
        { status: 403 },
      )
    }
    const status = err.code === 'MASTERSINDIA_CONFIG' ? 500 : 502
    return NextResponse.json({ error: err.message, code: err.code || 'API_ERROR' }, { status })
  }
}
