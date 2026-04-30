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

  // /app/* — role-agnostic, only requires authentication. Per-route
  // permission checks happen server-side via userHasPermission().
  if (pathname.startsWith('/app/') || pathname === '/app') {
    if (!token) return NextResponse.redirect(new URL('/login', request.url))
    const decoded = await verifyTokenEdge(token)
    if (!decoded) return NextResponse.redirect(new URL('/login', request.url))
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
  }
  return map[role] || '/login'
}

export const config = {
  matcher: ['/admin/:path*', '/bdm/:path*', '/leader/:path*', '/member/:path*', '/app/:path*', '/login']
}
