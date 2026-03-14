import { NextResponse } from 'next/server'
import { jwtVerify } from 'jose'

const roleRoutes = {
  admin: ['/admin'],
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

export async function middleware(request) {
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

  // Protected routes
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
    bdm: '/bdm/dashboard',
    team_leader: '/leader/dashboard',
    team_member: '/member/dashboard',
  }
  return map[role] || '/login'
}

export const config = {
  matcher: ['/admin/:path*', '/bdm/:path*', '/leader/:path*', '/member/:path*', '/login']
}
