import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
// GET /api/company-settings — List all company profiles
export async function GET() {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    const db = forOrg(user.organizationId)

    const profiles = await db.companySettings.findMany({
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
    })

    // Company settings rarely change. 5-min browser cache + 1-day
    // stale-while-revalidate keeps invoice forms instant without
    // re-invoking on every page that needs branding.
    return NextResponse.json(
      { profiles },
      { headers: { 'Cache-Control': 'private, max-age=300, stale-while-revalidate=86400' } },
    )
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// POST /api/company-settings — Create a new company profile (admin only)
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user || !isAdmin(user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const body = await req.json()

    // If this is marked as default, unset others
    if (body.isDefault) {
      await db.companySettings.updateMany({
        where: { isDefault: true },
        data: { isDefault: false },
      })
    }

    const profile = await db.companySettings.create({
      data: {
        profileName: body.profileName || 'New Profile',
        isDefault: body.isDefault || false,
        companyName: body.companyName || '',
        companyAddress: body.companyAddress || '',
        companyGstin: body.companyGstin || '',
        companyEmail: body.companyEmail || '',
        companyPhone: body.companyPhone || '',
        companyState: body.companyState || '',
        companyPan: body.companyPan || '',
        logoUrl: body.logoUrl || null,
        signatureUrl: body.signatureUrl || null,
        upiQrUrl: body.upiQrUrl || null,
        bankName: body.bankName || '',
        bankAccountNo: body.bankAccountNo || '',
        bankIfsc: body.bankIfsc || '',
        bankBranch: body.bankBranch || '',
        termsAndConditions: body.termsAndConditions || 'Thanks for doing business with us!',
      },
    })

    return NextResponse.json({ profile }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
