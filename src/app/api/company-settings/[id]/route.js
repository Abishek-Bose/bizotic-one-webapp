import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
// GET /api/company-settings/[id] — Get single profile
export async function GET(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params
    const profile = await db.companySettings.findUnique({ where: { id } })

    if (!profile) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 })
    }

    return NextResponse.json({ profile })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// PUT /api/company-settings/[id] — Update a company profile (admin only)
export async function PUT(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user || !isAdmin(user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params
    const body = await req.json()

    const existing = await db.companySettings.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 })
    }

    // If setting as default, unset others first
    if (body.isDefault && !existing.isDefault) {
      await db.companySettings.updateMany({
        where: { isDefault: true },
        data: { isDefault: false },
      })
    }

    const profile = await db.companySettings.update({
      where: { id },
      data: {
        profileName: body.profileName ?? undefined,
        isDefault: body.isDefault ?? undefined,
        companyName: body.companyName ?? undefined,
        companyAddress: body.companyAddress ?? undefined,
        companyGstin: body.companyGstin ?? undefined,
        companyEmail: body.companyEmail ?? undefined,
        companyPhone: body.companyPhone ?? undefined,
        companyState: body.companyState ?? undefined,
        companyPan: body.companyPan ?? undefined,
        logoUrl: body.logoUrl ?? undefined,
        signatureUrl: body.signatureUrl ?? undefined,
        upiQrUrl: body.upiQrUrl ?? undefined,
        bankName: body.bankName ?? undefined,
        bankAccountNo: body.bankAccountNo ?? undefined,
        bankIfsc: body.bankIfsc ?? undefined,
        bankBranch: body.bankBranch ?? undefined,
        termsAndConditions: body.termsAndConditions ?? undefined,
      },
    })

    return NextResponse.json({ profile })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// DELETE /api/company-settings/[id] — Delete a company profile (admin only)
export async function DELETE(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user || !isAdmin(user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params

    const existing = await db.companySettings.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 })
    }

    await db.companySettings.delete({ where: { id } })

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
