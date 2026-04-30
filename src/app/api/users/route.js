import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin as checkIsAdmin } from '@/lib/roles'
import bcrypt from 'bcryptjs'

// GET /api/users — List users. Admin sees all; BDM and team leaders can
// fetch the list when filtered by role (needed to populate the team-leader
// dropdown when assigning tasks).
export async function GET(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    const isAdmin = checkIsAdmin(user)
    const { searchParams } = new URL(req.url)
    const role = searchParams.get('role')
    const active = searchParams.get('active')
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '10', 10)

    // Non-admin users may only fetch when filtering by a specific role
    // (e.g. BDM fetching team_leader list for task assignment).
    if (!isAdmin && !role) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const where = { isDeleted: false }

    if (role) where.role = role
    if (active === 'true') where.isActive = true
    if (active === 'false') where.isActive = false

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          employeeId: true,
          role: true,
          designation: true,
          teamId: true,
          team: { select: { id: true, name: true } },
          isActive: true,
          createdAt: true,
          updatedAt: true
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.user.count({ where })
    ])

    return NextResponse.json({ users, total, page, limit, totalPages: Math.ceil(total / limit) })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// POST /api/users — Create new user (Admin only)
export async function POST(req) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!checkIsAdmin(user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { name, email: rawEmail, password, role, teamId, phone, designation } = await req.json()

    if (!name || !rawEmail || !password || !role || !phone) {
      return NextResponse.json(
        { error: 'name, email, password, role, and phone are required' },
        { status: 400 }
      )
    }

    // Email is stored lowercased so logins are case-insensitive in practice.
    const email = String(rawEmail).trim().toLowerCase()

    const validRoles = ['admin', 'sub-admin', 'bdm', 'team_leader', 'team_member']
    if (!validRoles.includes(role)) {
      return NextResponse.json(
        { error: `Invalid role. Must be one of: ${validRoles.join(', ')}` },
        { status: 400 }
      )
    }

    // Check if email already exists (case-insensitive — covers any legacy
    // mixed-case rows that pre-date the normalisation above).
    const existing = await prisma.user.findFirst({
      where: { email: { equals: email, mode: 'insensitive' } },
    })
    if (existing) {
      return NextResponse.json({ error: 'Email already exists' }, { status: 409 })
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    // Auto-generate serial employee ID (EMP001, EMP002, ...)
    const lastUser = await prisma.user.findFirst({
      where: { employeeId: { not: null } },
      orderBy: { employeeId: 'desc' },
      select: { employeeId: true },
    })
    const lastNum = lastUser?.employeeId ? parseInt(lastUser.employeeId.replace('EMP', ''), 10) : 0
    const employeeId = `EMP${String((lastNum || 0) + 1).padStart(3, '0')}`

    const newUser = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role,
        phone,
        employeeId,
        designation: designation || null,
        ...(teamId ? { team: { connect: { id: teamId } } } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        employeeId: true,
        role: true,
        designation: true,
        teamId: true,
        isActive: true,
        createdAt: true
      }
    })

    return NextResponse.json({ user: newUser }, { status: 201 })
  } catch (err) {
    console.error('Create user error:', err)
    return NextResponse.json({ error: 'Server error', details: err?.message || String(err) }, { status: 500 })
  }
}
