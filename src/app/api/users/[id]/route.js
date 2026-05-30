import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
import bcrypt from 'bcryptjs'

// GET /api/users/[id] — Get single user (Admin only)
export async function GET(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!isAdmin(user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params

    const foundUser = await db.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        designation: true,
        teamId: true,
        isActive: true,
        isDeleted: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            clientsManaged: true,
            tasksAssigned: true,
            tasksLed: true
          }
        }
      }
    })

    if (!foundUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    return NextResponse.json({ user: foundUser })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// PUT /api/users/[id] — Update user (Admin only)
export async function PUT(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!isAdmin(user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params
    const body = await req.json()

    const existing = await db.user.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Validate role if changing
    if (body.role) {
      const validRoles = ['admin', 'sub-admin', 'bdm', 'team_leader', 'team_member']
      if (!validRoles.includes(body.role)) {
        return NextResponse.json(
          { error: `Invalid role. Must be one of: ${validRoles.join(', ')}` },
          { status: 400 }
        )
      }
    }

    // Normalise + uniqueness-check email if changing. Stored lowercase so
    // login lookups stay case-insensitive in practice.
    if (body.email) {
      body.email = String(body.email).trim().toLowerCase()
      if (body.email !== existing.email) {
        const duplicate = await db.user.findFirst({
          where: { email: { equals: body.email, mode: 'insensitive' }, id: { not: id } },
        })
        if (duplicate) {
          return NextResponse.json({ error: 'Email already exists' }, { status: 409 })
        }
      }
    }

    // Check employeeId uniqueness if changing
    if (body.employeeId && body.employeeId !== existing.employeeId) {
      const empDuplicate = await db.user.findUnique({ where: { employeeId: body.employeeId } })
      if (empDuplicate) {
        return NextResponse.json({ error: 'Employee ID already in use' }, { status: 409 })
      }
    }

    // Hash password if changing — bcrypt cost 12 to match all other paths.
    let hashedPassword
    if (body.password) {
      hashedPassword = await bcrypt.hash(body.password, 12)
    }

    const updated = await db.user.update({
      where: { id },
      data: {
        ...(body.name && { name: body.name }),
        ...(body.email && { email: body.email }),
        ...(hashedPassword && { password: hashedPassword }),
        ...(body.role && { role: body.role }),
        ...(body.teamId !== undefined && (body.teamId ? { team: { connect: { id: body.teamId } } } : { team: { disconnect: true } })),
        ...(body.isActive !== undefined && { isActive: body.isActive }),
        ...(body.phone !== undefined && { phone: body.phone || null }),
        ...(body.employeeId !== undefined && { employeeId: body.employeeId || null }),
        ...(body.designation !== undefined && { designation: body.designation || null }),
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
        updatedAt: true
      }
    })

    return NextResponse.json({ user: updated })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// DELETE /api/users/[id] — Soft delete user (Admin only)
export async function DELETE(req, { params }) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    if (!isAdmin(user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const db = forOrg(user.organizationId)

    const { id } = await params

    // Prevent self-deletion
    if (id === user.id) {
      return NextResponse.json({ error: 'Cannot delete your own account' }, { status: 400 })
    }

    const existing = await db.user.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    if (existing.isDeleted) {
      return NextResponse.json({ error: 'User is already deleted' }, { status: 400 })
    }

    await db.user.update({
      where: { id },
      data: { isDeleted: true, isActive: false }
    })

    return NextResponse.json({ success: true, message: 'User deleted' })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
