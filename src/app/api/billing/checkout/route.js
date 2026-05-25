import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { isOrgOwner } from '@/lib/roles'
import { isRazorpayConfigured, getKeyId, createRazorpaySubscription } from '@/lib/razorpay'

// POST /api/billing/checkout  { code, cycle } -> Razorpay subscription handle
export async function POST(req) {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  if (!isOrgOwner(user)) return NextResponse.json({ error: 'Only the organization owner can manage billing' }, { status: 403 })
  if (!isRazorpayConfigured()) {
    return NextResponse.json({ error: 'Billing is not configured yet' }, { status: 503 })
  }

  const body = await req.json()
  const code = String(body.code || '').toUpperCase()
  const cycle = String(body.cycle || '').toUpperCase()
  if (!['BASIC', 'STANDARD', 'BUSINESS', 'ENTERPRISE'].includes(code) || !['MONTHLY', 'ANNUAL'].includes(cycle)) {
    return NextResponse.json({ error: 'Invalid plan or cycle' }, { status: 400 })
  }

  const plan = await prisma.plan.findFirst({ where: { code, cycle } })
  if (!plan || !plan.razorpayPlanId) {
    return NextResponse.json({ error: 'Plan is not available for self-serve checkout' }, { status: 400 })
  }

  const subscription = await createRazorpaySubscription({
    planId: plan.razorpayPlanId,
    notes: { organizationId: user.organizationId, planId: plan.id },
  })

  // Record the pending Razorpay subscription id on the org's subscription;
  // status flips to ACTIVE when the webhook confirms activation.
  await prisma.subscription.upsert({
    where: { organizationId: user.organizationId },
    update: { planId: plan.id, razorpaySubscriptionId: subscription.id },
    create: { organizationId: user.organizationId, planId: plan.id, razorpaySubscriptionId: subscription.id, status: 'TRIALING' },
  })

  return NextResponse.json({
    subscriptionId: subscription.id,
    keyId: getKeyId(),
    shortUrl: subscription.short_url || null,
  })
}
