import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'

export async function GET() {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const db = forOrg(user.organizationId)

    const year = new Date().getFullYear()
    const yearStart = new Date(year, 0, 1)
    const yearEnd = new Date(year + 1, 0, 1)

    const [total, activeThisYear, gazetted, restricted, company, optional] = await Promise.all([
      db.holiday.count(),
      db.holiday.count({ where: { isActive: true, date: { gte: yearStart, lt: yearEnd } } }),
      db.holiday.count({ where: { type: 'GAZETTED' } }),
      db.holiday.count({ where: { type: 'RESTRICTED' } }),
      db.holiday.count({ where: { type: 'COMPANY' } }),
      db.holiday.count({ where: { type: 'OPTIONAL' } }),
    ])

    return NextResponse.json({
      total,
      activeThisYear,
      currentYear: year,
      byType: { gazetted, restricted, company, optional },
    })
  } catch (err) {
    console.error('GET /api/holidays/summary error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
