import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { createNotification } from '@/lib/notifications'

// Office hours: 10:00 AM – 7:00 PM IST. 15-minute grace before LATE kicks in.
const LATE_HOUR = 10
const LATE_MINUTE = 16 // 10:16 AM IST — at or past this is LATE (10:15 is on time)
const ABSENT_CUTOFF_HOUR = 15 // 3:00 PM IST — check-in after this marks ABSENT
const WARNING_DAYS = 3 // warn for first 3 consecutive late days

function getTodayIST() {
  const now = new Date()
  const ist = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }))
  ist.setHours(0, 0, 0, 0)
  return ist
}

function getNowIST() {
  return new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }))
}

// POST /api/attendance/check-in
export async function POST() {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    const db = forOrg(user.organizationId)

    const today = getTodayIST()
    const nowIST = getNowIST()

    const existing = await db.attendance.findUnique({
      where: { userId_date: { userId: user.id, date: today } },
    })

    if (existing?.checkIn) {
      return NextResponse.json({ attendance: existing, message: 'Already checked in' })
    }

    // Check if late (10:16 AM IST or later) or past absent cutoff (3 PM IST)
    const isLate = nowIST.getHours() > LATE_HOUR || (nowIST.getHours() === LATE_HOUR && nowIST.getMinutes() >= LATE_MINUTE)
    const isAbsent = nowIST.getHours() >= ABSENT_CUTOFF_HOUR
    const status = isAbsent ? 'ABSENT' : 'PRESENT'

    const attendance = await db.attendance.upsert({
      where: { userId_date: { userId: user.id, date: today } },
      update: { checkIn: new Date(), status, isLate },
      create: { userId: user.id, date: today, checkIn: new Date(), status, isLate },
    })

    // Past 3 PM cutoff — notify employee + admins about absent marking
    if (isAbsent) {
      createNotification({
        userId: user.id,
        type: 'MARKED_ABSENT',
        title: 'Marked Absent',
        message: `You checked in after 3:00 PM. As per policy, you have been marked ABSENT for today.`,
        link: null,
      })
      notifyAdmins(
        db,
        'MARKED_ABSENT',
        'Employee Marked Absent',
        `${user.name} checked in after the 3:00 PM cutoff and has been marked ABSENT.`
      )
      return NextResponse.json({ attendance, isLate, isAbsent }, { status: 201 })
    }

    // If late, check consecutive late streak and send appropriate notification
    if (isLate) {
      const streak = await getConsecutiveLateCount(db, user.id, today)

      if (streak > WARNING_DAYS) {
        // Salary deduction notice to the employee
        createNotification({
          userId: user.id,
          type: 'LATE_DEDUCTION',
          title: 'Salary Deduction Notice',
          message: `You have been late ${streak} days in a row. This will result in a salary deduction. Please be on time.`,
          link: null,
        })
        // Notify all admins
        notifyAdmins(
          db,
          'LATE_DEDUCTION',
          'Salary Deduction — Late Streak',
          `${user.name} has been late ${streak} consecutive days. Salary deduction applicable.`
        )
      } else {
        // Warning to the employee
        createNotification({
          userId: user.id,
          type: 'LATE_WARNING',
          title: 'Late Check-in Warning',
          message: `You checked in late today (after 10:15 AM). Late streak: ${streak} day${streak > 1 ? 's' : ''}. ${WARNING_DAYS - streak > 0 ? `${WARNING_DAYS - streak} more will trigger salary deduction.` : 'Next late will trigger salary deduction.'}`,
          link: null,
        })
        // Notify admins on every late
        notifyAdmins(
          db,
          'LATE_WARNING',
          'Employee Late Check-in',
          `${user.name} checked in late. Consecutive late days: ${streak}/${WARNING_DAYS} before deduction.`
        )
      }
    }

    return NextResponse.json({ attendance, isLate }, { status: 201 })
  } catch (err) {
    console.error('Check-in error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// Count consecutive late days ending at (and including) today
async function getConsecutiveLateCount(db, userId, today) {
  const records = await db.attendance.findMany({
    where: { userId, date: { lte: today }, isLate: true },
    orderBy: { date: 'desc' },
    take: 30, // look back up to 30 days
    select: { date: true },
  })

  if (records.length === 0) return 0

  let count = 0
  const checkDate = new Date(today)

  for (const record of records) {
    const recDate = new Date(record.date)
    // Skip weekends (Sundays) when counting streak
    while (checkDate >= recDate) {
      if (checkDate.toDateString() === recDate.toDateString()) {
        count++
        checkDate.setDate(checkDate.getDate() - 1)
        // Skip Sunday
        if (checkDate.getDay() === 0) checkDate.setDate(checkDate.getDate() - 1)
        break
      }
      // If there's a gap (a day that wasn't late), streak is broken
      // But only if that day was a working day (not Sunday)
      if (checkDate.getDay() !== 0) {
        return count
      }
      checkDate.setDate(checkDate.getDate() - 1)
    }
  }

  return count
}

async function notifyAdmins(db, type, title, message) {
  try {
    const admins = await db.user.findMany({
      where: { role: { in: ['admin', 'sub-admin'] }, isDeleted: false, isActive: true },
      select: { id: true },
    })
    for (const admin of admins) {
      createNotification({ userId: admin.id, type, title, message, link: '/admin/attendance' })
    }
  } catch { /* ignore */ }
}
