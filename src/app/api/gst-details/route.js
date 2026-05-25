import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
const DOC_FIELDS = [
  'aadhaar',
  'pan',
  'photo',
  'shopGeoTag',
  'rentAgreement',
  'landReceipts',
  'electricityBill',
  'noc',
  'other',
]

const ALLOWED_FIRM_TYPES = ['INDIVIDUAL', 'PARTNERSHIP', 'COMPANY']

// GET /api/gst-details — list all, or fetch one by ?clientId=
export async function GET(req) {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const db = forOrg(user.organizationId)

  const { searchParams } = new URL(req.url)
  const clientId = searchParams.get('clientId')

  if (clientId) {
    const detail = await db.gstDetail.findUnique({
      where: { clientId },
      include: { client: { select: { id: true, clientName: true, clientShortCode: true } } },
    })
    return NextResponse.json({ gstDetail: detail })
  }

  const details = await db.gstDetail.findMany({
    include: { client: { select: { id: true, clientName: true, clientShortCode: true } } },
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json({ gstDetails: details })
}

// POST /api/gst-details — create or update GST detail for a client (JSON)
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const body = await req.json()
    const {
      clientId,
      firmName,
      firmType,
      email,
      mobile,
      authorisedPerson,
      businessAddress,
      otherDescription,
    } = body

    if (!clientId || !firmName || !firmType || !email || !mobile || !authorisedPerson || !businessAddress) {
      return NextResponse.json({ error: 'All firm detail fields are required' }, { status: 400 })
    }
    if (!ALLOWED_FIRM_TYPES.includes(firmType)) {
      return NextResponse.json({ error: 'Invalid firm type' }, { status: 400 })
    }

    const client = await db.client.findUnique({ where: { id: clientId } })
    if (!client) return NextResponse.json({ error: 'Client not found' }, { status: 404 })

    const docFlags = {}
    for (const field of DOC_FIELDS) {
      docFlags[field] = Boolean(body[field])
    }

    const data = {
      clientId,
      firmName,
      firmType,
      email,
      mobile,
      authorisedPerson,
      businessAddress,
      otherDescription: otherDescription || null,
      ...docFlags,
    }

    const existing = await db.gstDetail.findUnique({ where: { clientId } })
    const saved = existing
      ? await db.gstDetail.update({ where: { clientId }, data })
      : await db.gstDetail.create({ data })

    return NextResponse.json({ gstDetail: saved }, { status: existing ? 200 : 201 })
  } catch (err) {
    console.error('GST detail save error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
