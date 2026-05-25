import { NextResponse } from 'next/server'
import { PORTAL_COOKIE } from '@/lib/portalAuth'

// POST /api/portal/auth/logout — clear the portal session.
export async function POST() {
  const res = NextResponse.json({ success: true })
  res.cookies.set(PORTAL_COOKIE, '', { httpOnly: true, maxAge: 0, path: '/' })
  return res
}
