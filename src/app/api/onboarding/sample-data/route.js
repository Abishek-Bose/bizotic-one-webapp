import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

// One bundle of demo records the seeder writes. Keeping them in a single
// constant makes it obvious to a reviewer what a fresh tenant looks like
// after onboarding, and lets us tweak copy in one place.
const SAMPLE_CLIENT = {
  clientName: 'Acme Demo Pvt Ltd',
  clientShortCode: 'ACME-DEMO',
  gstin: '22AAAAA0000A1Z5',
  email: 'demo@acme.example',
  phone: '+91 98765 43210',
  state: 'Maharashtra',
  billingAddress: '101, Demo Towers, BKC, Mumbai, MH 400051',
}

const SAMPLE_DEAL = {
  name: 'GST + Bookkeeping retainer — Acme Demo',
  value: 60000,
  stage: 'PROPOSAL',
  pipeline: 'SALES',
  probability: 60,
  description: 'Sample deal seeded during onboarding. Safe to delete from "Clear sample data" on the Clients page.',
}

const SAMPLE_LEAD = {
  name: 'Priya Sharma',
  company: 'Lighthouse Logistics',
  phone: '+91 90000 12345',
  email: 'priya@lighthouse.example',
  city: 'Pune',
  state: 'Maharashtra',
  status: 'NEW',
  source: 'Sample data',
  notes: 'Seeded during onboarding so the Leads board has something to play with.',
}

// POST /api/onboarding/sample-data — idempotent seed. Skips if the org has
// already been seeded. Org-owner only — teammates shouldn't be able to
// re-pollute the workspace.
export async function POST() {
  const user = await getAuthUser()
  if (!user || !user.organizationId) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }
  if (user.orgRole !== 'org-owner') {
    return NextResponse.json({ error: 'Only the workspace owner can seed sample data' }, { status: 403 })
  }

  const organizationId = user.organizationId
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { samplesSeededAt: true },
  })
  if (org?.samplesSeededAt) {
    return NextResponse.json({ skipped: true, reason: 'already seeded' })
  }

  // Wrap in a transaction so a half-seeded org never appears. The client +
  // its deal + its task are linked; the lead is standalone.
  await prisma.$transaction(async (tx) => {
    const client = await tx.client.create({
      data: {
        ...SAMPLE_CLIENT,
        organizationId,
        isSample: true,
      },
    })

    await tx.deal.create({
      data: {
        ...SAMPLE_DEAL,
        organizationId,
        ownerId: user.id,
        clientId: client.id,
        expectedCloseDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        isSample: true,
      },
    })

    await tx.task.create({
      data: {
        organizationId,
        clientId: client.id,
        category: 'GST',
        description: 'File GSTR-1 for Acme Demo (sample task)',
        deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        assignedById: user.id,
        teamLeaderId: user.id,
        isSample: true,
      },
    })

    await tx.lead.create({
      data: {
        ...SAMPLE_LEAD,
        organizationId,
        assignedToId: user.id,
        assignedAt: new Date(),
        isSample: true,
      },
    })

    await tx.organization.update({
      where: { id: organizationId },
      data: { samplesSeededAt: new Date() },
    })
  })

  return NextResponse.json({ success: true })
}

// DELETE /api/onboarding/sample-data — clears every sample record for this
// org. Org-owner only. Deletes children before parents so the cascade-free
// FK from Task/Deal -> Client doesn't bite.
export async function DELETE() {
  const user = await getAuthUser()
  if (!user || !user.organizationId) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }
  if (user.orgRole !== 'org-owner') {
    return NextResponse.json({ error: 'Only the workspace owner can clear sample data' }, { status: 403 })
  }

  const organizationId = user.organizationId
  const where = { organizationId, isSample: true }

  try {
    await prisma.$transaction([
      prisma.task.deleteMany({ where }),
      prisma.deal.deleteMany({ where }),
      prisma.lead.deleteMany({ where }),
      prisma.client.deleteMany({ where }),
      prisma.organization.update({
        where: { id: organizationId },
        data: { samplesSeededAt: null },
      }),
    ])
  } catch (e) {
    // The likely failure mode: the user attached a real invoice or payment to
    // the sample client, blocking the cascade-free FK delete. Surface that as
    // a friendly hint instead of a 500.
    return NextResponse.json(
      { error: 'Some sample records could not be removed because real records are linked to them. Delete those first.' },
      { status: 409 }
    )
  }

  return NextResponse.json({ success: true })
}

// GET /api/onboarding/sample-data — { hasSamples: boolean } so UIs can hide
// the "Clear sample data" button when there's nothing to clear.
export async function GET() {
  const user = await getAuthUser()
  if (!user || !user.organizationId) return NextResponse.json({ hasSamples: false })
  const c = await prisma.client.count({
    where: { organizationId: user.organizationId, isSample: true },
  })
  return NextResponse.json({ hasSamples: c > 0 })
}
