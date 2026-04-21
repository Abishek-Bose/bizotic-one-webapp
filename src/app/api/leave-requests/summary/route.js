import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
// GET /api/leave-requests/summary
// Admin-only. Returns counts for the KPI tiles + a rolling-window pipeline summary.
export async function GET() {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const now = new Date()
    const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const last15 = new Date(now); last15.setDate(last15.getDate() - 15)
    const last30 = new Date(now); last30.setDate(last30.getDate() - 30)

    const [
      approved, rejected, pending, cancelled, total,
      thisMonthTotal, lastMonthTotal,
      win15Approved, win15Pending, win15Rejected, win15Total,
      win30Approved, win30Pending, win30Rejected, win30Total,
    ] = await Promise.all([
      prisma.leaveRequest.count({ where: { status: 'APPROVED' } }),
      prisma.leaveRequest.count({ where: { status: 'REJECTED' } }),
      prisma.leaveRequest.count({ where: { status: 'PENDING' } }),
      prisma.leaveRequest.count({ where: { status: 'CANCELLED' } }),
      prisma.leaveRequest.count(),
      prisma.leaveRequest.count({ where: { createdAt: { gte: startOfThisMonth } } }),
      prisma.leaveRequest.count({ where: { createdAt: { gte: startOfLastMonth, lt: startOfThisMonth } } }),
      prisma.leaveRequest.count({ where: { status: 'APPROVED', createdAt: { gte: last15 } } }),
      prisma.leaveRequest.count({ where: { status: 'PENDING', createdAt: { gte: last15 } } }),
      prisma.leaveRequest.count({ where: { status: 'REJECTED', createdAt: { gte: last15 } } }),
      prisma.leaveRequest.count({ where: { createdAt: { gte: last15 } } }),
      prisma.leaveRequest.count({ where: { status: 'APPROVED', createdAt: { gte: last30 } } }),
      prisma.leaveRequest.count({ where: { status: 'PENDING', createdAt: { gte: last30 } } }),
      prisma.leaveRequest.count({ where: { status: 'REJECTED', createdAt: { gte: last30 } } }),
      prisma.leaveRequest.count({ where: { createdAt: { gte: last30 } } }),
    ])

    // Approval rate denominator should exclude pending (not-yet-decided) and cancelled.
    const reviewedTotal = approved + rejected
    const approvalRate = reviewedTotal === 0 ? 0 : Math.round((approved / reviewedTotal) * 1000) / 10
    const rejectionRate = reviewedTotal === 0 ? 0 : Math.round((rejected / reviewedTotal) * 1000) / 10

    // Month-over-month trend as signed percent.
    const trendPct = lastMonthTotal === 0
      ? (thisMonthTotal === 0 ? 0 : 100)
      : Math.round(((thisMonthTotal - lastMonthTotal) / lastMonthTotal) * 1000) / 10

    return NextResponse.json({
      totals: { approved, rejected, pending, cancelled, total },
      approvalRate,
      rejectionRate,
      thisMonthTotal,
      lastMonthTotal,
      trendPct,
      windows: {
        last15: { approved: win15Approved, pending: win15Pending, rejected: win15Rejected, total: win15Total },
        last30: { approved: win30Approved, pending: win30Pending, rejected: win30Rejected, total: win30Total },
      },
    })
  } catch (err) {
    console.error('GET /api/leave-requests/summary error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
