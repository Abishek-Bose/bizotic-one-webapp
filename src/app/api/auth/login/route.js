import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import bcrypt from 'bcryptjs'
import { signToken } from '@/lib/jwt'
import { createNotification } from '@/lib/notifications'

export async function POST(req) {
  try {
    const { email, password } = await req.json()

    const user = await prisma.user.findUnique({
      where: { email }
    })

    if (!user || user.isDeleted) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      )
    }

    if (!user.isActive) {
      return NextResponse.json(
        { error: 'Account is deactivated' },
        { status: 403 }
      )
    }

    const valid = await bcrypt.compare(password, user.password)
    if (!valid) {
      try {
        const forwarded = req.headers.get('x-forwarded-for')
        const ip = forwarded ? forwarded.split(',')[0].trim() : req.headers.get('x-real-ip') || 'unknown'
        const ua = req.headers.get('user-agent') || 'unknown'
        await prisma.loginHistory.create({ data: { userId: user.id, ipAddress: ip, device: ua, status: 'Failed' } })
      } catch {}
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      )
    }

    // Mark user as online and record time log
    await prisma.user.update({
      where: { id: user.id },
      data: { isOnline: true, lastSeen: new Date() },
    })

    await prisma.timeLog.create({
      data: { userId: user.id, action: 'login', timestamp: new Date() },
    })

    try {
      const forwarded = req.headers.get('x-forwarded-for')
      const ip = forwarded ? forwarded.split(',')[0].trim() : req.headers.get('x-real-ip') || 'unknown'
      const ua = req.headers.get('user-agent') || 'unknown'
      await prisma.loginHistory.create({ data: { userId: user.id, ipAddress: ip, device: ua, status: 'Success' } })
    } catch {}

    // Create attendance record for today if not exists & send check-in notification
    try {
      const todayIST = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }))
      todayIST.setHours(0, 0, 0, 0)
      const existing = await prisma.attendance.findUnique({
        where: { userId_date: { userId: user.id, date: todayIST } },
      })
      if (!existing) {
        await prisma.attendance.create({
          data: { userId: user.id, date: todayIST, status: 'ABSENT' },
        })
      }
      if (!existing?.checkIn) {
        createNotification({
          userId: user.id,
          type: 'ATTENDANCE_CHECKIN',
          title: 'Mark Your Attendance',
          message: 'You have logged in. Please check in to mark your attendance for today.',
          link: null,
        })
      }
    } catch { /* ignore attendance errors */ }

    const token = signToken({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    })

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    })

    response.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7
    })

    return response
  } catch (err) {
    console.error('Login error:', err)
    return NextResponse.json(
      { error: 'Server error', details: err?.message || String(err) },
      { status: 500 }
    )
  }
}
