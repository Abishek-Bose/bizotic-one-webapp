import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin as checkIsAdmin } from '@/lib/roles'
import { validatePhone, normalisePhone } from '@/lib/validation'
import { assertCanAddUser, PlanLimitError } from '@/lib/plans'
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
    const db = forOrg(user.organizationId)

    const { searchParams } = new URL(req.url)
    const role = searchParams.get('role')
    const active = searchParams.get('active')
    const excludeAdmin = searchParams.get('excludeAdmin') === 'true'
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '10', 10)

    // Authenticated users can list users so the task-assignment picker, chat,
    // and team views can populate. Sensitive fields are not selected below.
    const where = { isDeleted: false }

    if (role) where.role = role
    if (active === 'true') where.isActive = true
    if (active === 'false') where.isActive = false
    // Used by the task-assignment picker — admins/sub-admins are never
    // valid assignees, so callers can drop them at the source.
    if (excludeAdmin) where.role = { notIn: ['admin', 'sub-admin'] }

    const [users, total] = await Promise.all([
      db.user.findMany({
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
      db.user.count({ where })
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

    // Plan seat limit.
    try {
      await assertCanAddUser(user.organizationId)
    } catch (e) {
      if (e instanceof PlanLimitError) {
        return NextResponse.json({ error: e.message, code: e.code, upgrade: true }, { status: 402 })
      }
      throw e
    }

    const { name, email: rawEmail, password, role, teamId, phone, designation } = await req.json()

    if (!name || !rawEmail || !password || !role || !phone) {
      return NextResponse.json(
        { error: 'name, email, password, role, and phone are required' },
        { status: 400 }
      )
    }

    // Format-validate the phone before we hash the password and write the
    // row. Required at this gate, since the caller already supplied one.
    const phoneError = validatePhone(phone, { required: true })
    if (phoneError) {
      return NextResponse.json({ error: phoneError }, { status: 400 })
    }
    const normalisedPhone = normalisePhone(phone)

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

    // Sprint 5 hardening: bcrypt cost 12 across all password-write paths.
    const hashedPassword = await bcrypt.hash(password, 12)

    // Auto-generate serial employee ID (EMP001, EMP002, ...), per organization.
    const lastUser = await prisma.user.findFirst({
      where: { employeeId: { not: null }, organizationId: user.organizationId },
      orderBy: { employeeId: 'desc' },
      select: { employeeId: true },
    })
    const lastNum = lastUser?.employeeId ? parseInt(lastUser.employeeId.replace('EMP', ''), 10) : 0
    const employeeId = `EMP${String((lastNum || 0) + 1).padStart(3, '0')}`

    // Look up the org's Role record so we can populate roleRefId at create
    // time. Without this, getUserPermissions() returns [] for the new user
    // (roleRef is null) and they hit the app with an effectively empty sidebar
    // and 403 on every gated route. seedRbac() back-fills this when invoked
    // explicitly, but POST /api/users is the natural place to do it eagerly.
    const roleRef = await prisma.role.findUnique({
      where: { organizationId_key: { organizationId: user.organizationId, key: role } },
      select: { id: true },
    })

    const newUser = await prisma.user.create({
      data: {
        organizationId: user.organizationId,
        name,
        email,
        password: hashedPassword,
        role,
        roleRefId: roleRef?.id ?? null,
        phone: normalisedPhone,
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
