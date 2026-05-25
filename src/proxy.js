import { NextResponse } from 'next/server'
import { jwtVerify } from 'jose'

// sub-admin acts on admin's behalf, so it gets the same URL prefix.
// Permission-level differences (admin-only ops) are still enforced inside
// each handler via isAdmin / userHasPermission.
const roleRoutes = {
  admin: ['/admin'],
  'sub-admin': ['/admin'],
  bdm: ['/bdm'],
  team_leader: ['/leader'],
  team_member: ['/member'],
}

async function verifyTokenEdge(token) {
  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET)
    const { payload } = await jwtVerify(token, secret)
    // Portal tokens must never authenticate a staff route.
    if (payload.aud === 'portal') return null
    return payload
  } catch {
    return null
  }
}

// Edge-safe trial check (no DB): the JWT carries subStatus/trialEndsAt/isInternal
// (set at login and refreshed by /api/auth/me). An org is gated only when it is
// not internal, has no active subscription, and its trial end is in the past.
// Legacy tokens without trialEndsAt are never gated (they refresh on next load).
function trialExpired(decoded) {
  if (!decoded || decoded.isInternal) return false
  if (decoded.subStatus === 'ACTIVE') return false
  if (!decoded.trialEndsAt) return false
  return Date.now() > Number(decoded.trialEndsAt)
}

// Separate verifier for the client-portal lane (distinct cookie + audience).
async function verifyPortalEdge(token) {
  try {
    const secret = new TextEncoder().encode(process.env.PORTAL_JWT_SECRET || process.env.JWT_SECRET)
    const { payload } = await jwtVerify(token, secret, { audience: 'portal' })
    return payload
  } catch {
    return null
  }
}

export async function proxy(request) {
  const { pathname } = request.nextUrl
  const token = request.cookies.get('token')?.value

  // If going to login and already logged in → redirect to dashboard
  if (pathname === '/login') {
    if (token) {
      const decoded = await verifyTokenEdge(token)
      if (decoded) {
        return NextResponse.redirect(new URL(getDashboard(decoded.role), request.url))
      }
    }
    return NextResponse.next()
  }

  // Backward-compat redirects: features that used to live under /admin/* are
  // now in the role-shared /app/* space. Any user (including admin) gets
  // bounced to the new URL — saves bookmarks and old internal links.
  const SHARED_REDIRECTS = [
    { from: '/admin/deals', to: '/app/deals' },
    { from: '/admin/leads', to: '/app/leads' },
    { from: '/admin/clients', to: '/app/clients' },
    { from: '/bdm/clients', to: '/app/clients' },
    { from: '/admin/gst-taxpayer', to: '/app/gst-taxpayer' },
    { from: '/admin/gst-log', to: '/app/gst-log' },
    { from: '/admin/gst', to: '/app/gst' },
  ]
  for (const { from, to } of SHARED_REDIRECTS) {
    if (pathname === from || pathname.startsWith(from + '/')) {
      return NextResponse.redirect(new URL(pathname.replace(from, to) + request.nextUrl.search, request.url))
    }
  }

  // Public routes (landing, pricing, features, about, security, signup,
  // verify) are intentionally NOT in the matcher below, so the proxy never
  // runs on them — they are reachable without a token. The root path '/'
  // renders the marketing landing and handles its own
  // authenticated→dashboard redirect server-side.

  // /portal/* — the client-portal lane, gated on the portal_token cookie
  // (NOT the staff token). The portal login page is public.
  if (pathname.startsWith('/portal')) {
    if (pathname === '/portal/login') return NextResponse.next()
    const portalToken = request.cookies.get('portal_token')?.value
    if (!portalToken) return NextResponse.redirect(new URL('/portal/login', request.url))
    const decoded = await verifyPortalEdge(portalToken)
    if (!decoded) return NextResponse.redirect(new URL('/portal/login', request.url))
    return NextResponse.next()
  }

  // /platform/* — Bizotic platform-owner operator lane (Phase 11). Accepts
  // either a real platform_owner token OR a token currently in a view-as
  // support session (so the operator can end the session from /platform).
  if (pathname === '/platform' || pathname.startsWith('/platform/')) {
    if (!token) return NextResponse.redirect(new URL('/login', request.url))
    const decoded = await verifyTokenEdge(token)
    if (!decoded) return NextResponse.redirect(new URL('/login', request.url))
    const isOperator = decoded.role === 'platform_owner'
    const inSupport = !!decoded.supportSession
    if (!isOperator && !inSupport) return NextResponse.redirect(new URL('/unauthorized', request.url))
    return NextResponse.next()
  }

  // /billing — the subscription/upgrade page. Requires auth, but is NEVER
  // trial-gated (it's the escape hatch for an expired-trial org to subscribe).
  if (pathname === '/billing' || pathname.startsWith('/billing/')) {
    if (!token) return NextResponse.redirect(new URL('/login', request.url))
    const decoded = await verifyTokenEdge(token)
    if (!decoded) return NextResponse.redirect(new URL('/login', request.url))
    return NextResponse.next()
  }

  // /onboarding — requires auth (the verified-but-not-onboarded gate itself
  // lives in the authenticated layout, which can read onboardedAt from the DB).
  if (pathname.startsWith('/onboarding')) {
    if (!token) return NextResponse.redirect(new URL('/login', request.url))
    const decoded = await verifyTokenEdge(token)
    if (!decoded) return NextResponse.redirect(new URL('/login', request.url))
    return NextResponse.next()
  }

  // /app/* — role-agnostic, only requires authentication. Per-route
  // permission checks happen server-side via userHasPermission().
  if (pathname.startsWith('/app/') || pathname === '/app') {
    if (!token) return NextResponse.redirect(new URL('/login', request.url))
    const decoded = await verifyTokenEdge(token)
    if (!decoded) return NextResponse.redirect(new URL('/login', request.url))
    if (trialExpired(decoded)) return NextResponse.redirect(new URL('/billing', request.url))
    return NextResponse.next()
  }

  // Role-locked URL prefixes — kept for features that haven't moved to /app yet.
  const isProtected = ['/admin', '/bdm', '/leader', '/member'].some(r =>
    pathname.startsWith(r)
  )

  if (isProtected) {
    if (!token) {
      return NextResponse.redirect(new URL('/login', request.url))
    }

    const decoded = await verifyTokenEdge(token)
    if (!decoded) {
      return NextResponse.redirect(new URL('/login', request.url))
    }

    // Check role access
    const allowed = roleRoutes[decoded.role]?.some(r => pathname.startsWith(r))
    if (!allowed) {
      return NextResponse.redirect(new URL('/unauthorized', request.url))
    }

    // Expired trial with no active subscription → upgrade wall.
    if (trialExpired(decoded)) {
      return NextResponse.redirect(new URL('/billing', request.url))
    }
  }

  return NextResponse.next()
}

function getDashboard(role) {
  const map = {
    admin: '/admin/dashboard',
    'sub-admin': '/admin/dashboard',
    bdm: '/bdm/dashboard',
    team_leader: '/leader/dashboard',
    team_member: '/member/dashboard',
    platform_owner: '/platform/customers',
  }
  return map[role] || '/login'
}

export const config = {
  matcher: ['/admin/:path*', '/bdm/:path*', '/leader/:path*', '/member/:path*', '/app/:path*', '/portal/:path*', '/onboarding/:path*', '/onboarding', '/billing/:path*', '/billing', '/platform/:path*', '/platform', '/login']
}
