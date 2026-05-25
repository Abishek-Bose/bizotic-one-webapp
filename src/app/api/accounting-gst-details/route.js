import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
// GET /api/accounting-gst-details — List all accounting GST details
export async function GET() {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    const db = forOrg(user.organizationId)

    const gstDetails = await db.accountingGstDetail.findMany({
      include: {
        accountingClient: {
          select: { id: true, clientName: true, clientShortCode: true, gstin: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ gstDetails })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// POST /api/accounting-gst-details — Create or update GST detail
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!isAdmin(user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const body = await req.json()
    const { accountingClientId, firmName, firmType, email, mobile, authorisedPerson, businessAddress } = body

    if (!accountingClientId || !firmName || !firmType || !email || !mobile || !authorisedPerson || !businessAddress) {
      return NextResponse.json({ error: 'All required fields must be provided' }, { status: 400 })
    }

    // Check if client exists
    const client = await db.accountingClient.findUnique({ where: { id: accountingClientId } })
    if (!client) {
      return NextResponse.json({ error: 'Accounting client not found' }, { status: 404 })
    }

    // Upsert — create or update
    const gstDetail = await db.accountingGstDetail.upsert({
      where: { accountingClientId },
      create: {
        accountingClientId,
        firmName,
        firmType,
        email,
        mobile,
        authorisedPerson,
        businessAddress,
        aadhaar: body.aadhaar || false,
        pan: body.pan || false,
        photo: body.photo || false,
        shopGeoTag: body.shopGeoTag || false,
        rentAgreement: body.rentAgreement || false,
        landReceipts: body.landReceipts || false,
        electricityBill: body.electricityBill || false,
        noc: body.noc || false,
        other: body.other || false,
        otherDescription: body.otherDescription || null,
      },
      update: {
        firmName,
        firmType,
        email,
        mobile,
        authorisedPerson,
        businessAddress,
        aadhaar: body.aadhaar || false,
        pan: body.pan || false,
        photo: body.photo || false,
        shopGeoTag: body.shopGeoTag || false,
        rentAgreement: body.rentAgreement || false,
        landReceipts: body.landReceipts || false,
        electricityBill: body.electricityBill || false,
        noc: body.noc || false,
        other: body.other || false,
        otherDescription: body.otherDescription || null,
      },
    })

    return NextResponse.json({ gstDetail }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
