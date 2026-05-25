import { NextResponse } from 'next/server'
import { getAuthUser } from '@/lib/auth'
import { getUsage } from '@/lib/plans'

// GET /api/billing/usage — current plan, seat usage and remaining GST credits
// for the caller's organization.
export async function GET() {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  if (!user.organizationId) return NextResponse.json({ error: 'No organization' }, { status: 400 })

  const usage = await getUsage(user.organizationId)
  if (!usage) return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
  return NextResponse.json(usage)
}
