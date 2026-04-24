import { NextResponse } from 'next/server'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
import { searchGstin } from '@/lib/mastersIndia'

// GET /api/gst/search?gstin=27AAAAA0000A1Z5
// Proxies the Masters India "Search GST TaxPayer" lookup so the UI can
// auto-fill firm name / status / taxpayer type from the GSTIN.
export async function GET(req) {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  if (!isAdmin(user) && user.role !== 'bdm') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { searchParams } = new URL(req.url)
  const gstin = (searchParams.get('gstin') || '').trim().toUpperCase()
  if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9][A-Z][0-9A-Z]$/.test(gstin)) {
    return NextResponse.json({ error: 'Invalid GSTIN format' }, { status: 400 })
  }

  try {
    const data = await searchGstin(gstin)
    if (!data) return NextResponse.json({ error: 'GSTIN not found' }, { status: 404 })
    return NextResponse.json({ gstin, data })
  } catch (err) {
    const status = err.code === 'MASTERSINDIA_CONFIG' ? 500 : 502
    return NextResponse.json({ error: err.message, code: err.code || 'API_ERROR' }, { status })
  }
}
