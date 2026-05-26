import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

// GET /api/onboarding/checklist — first-run steps, completion derived from
// live data for the caller's organization. Sample data created by the seed
// endpoint counts toward completion intentionally — the user has *seen* a
// client, so the "Add your first client" step is reasonably "done" until
// they clear samples. Real records always count.
export async function GET() {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  if (!user.organizationId) return NextResponse.json({ error: 'No organization' }, { status: 400 })
  const organizationId = user.organizationId

  const [
    org,
    realClients,
    teamMates,
    realDeals,
    invoices,
    gstActivity,
    gstFilings,
    companySettings,
  ] = await Promise.all([
    prisma.organization.findUnique({
      where: { id: organizationId },
      select: { gstin: true, onboardingChecklistDismissedAt: true },
    }),
    prisma.client.count({ where: { organizationId, isSample: false } }),
    prisma.user.count({ where: { organizationId, isDeleted: false, isActive: true } }),
    prisma.deal.count({ where: { organizationId, isSample: false } }),
    prisma.invoice.count({ where: { organizationId } }),
    prisma.gstApiCall.count({ where: { organizationId } }),
    prisma.gstFilingEntry.count({ where: { organizationId } }),
    prisma.companySettings.findFirst({
      where: { organizationId },
      select: { logoUrl: true },
    }),
  ])

  const steps = [
    { key: 'gstin', label: "Add your firm's GSTIN", href: '/admin/settings/firm', done: Boolean(org?.gstin) },
    { key: 'teammate', label: 'Invite a teammate', href: '/admin/users', done: teamMates > 1 },
    { key: 'client', label: 'Add your first client', href: '/app/clients', done: realClients > 0 },
    { key: 'deal', label: 'Create your first deal', href: '/app/deals', done: realDeals > 0 },
    { key: 'invoice', label: 'Create your first invoice', href: '/admin/billing/new', done: invoices > 0 },
    { key: 'gst', label: 'Try the GST filing tracker', href: '/app/gst', done: gstActivity > 0 || gstFilings > 0 },
    { key: 'logo', label: 'Upload your firm logo', href: '/admin/settings/company', done: Boolean(companySettings?.logoUrl) },
  ]
  const allDone = steps.every((s) => s.done)

  return NextResponse.json({ steps, allDone, dismissed: Boolean(org?.onboardingChecklistDismissedAt) })
}
