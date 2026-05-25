import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

// GET /api/onboarding/checklist — first-run steps, completion derived from live
// data for the caller's organization.
export async function GET() {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  if (!user.organizationId) return NextResponse.json({ error: 'No organization' }, { status: 400 })
  const organizationId = user.organizationId

  const [clients, gstActivity, gstFilings, invoices, org] = await Promise.all([
    prisma.client.count({ where: { organizationId } }),
    prisma.gstApiCall.count({ where: { organizationId } }),
    prisma.gstFilingEntry.count({ where: { organizationId } }),
    prisma.invoice.count({ where: { organizationId } }),
    prisma.organization.findUnique({ where: { id: organizationId }, select: { onboardingChecklistDismissedAt: true } }),
  ])

  const steps = [
    { key: 'client', label: 'Add your first client', href: '/app/clients', done: clients > 0 },
    { key: 'gstin', label: 'Sync a client GSTIN', href: '/app/gst', done: gstActivity > 0 || gstFilings > 0 },
    { key: 'invoice', label: 'Create your first invoice', href: '/admin/billing/new', done: invoices > 0 },
  ]
  const allDone = steps.every((s) => s.done)

  return NextResponse.json({ steps, allDone, dismissed: Boolean(org?.onboardingChecklistDismissedAt) })
}
