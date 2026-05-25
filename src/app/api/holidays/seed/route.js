import { NextResponse } from 'next/server'
import { forOrg } from '@/lib/tenantPrisma'
import { getAuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/roles'
// Map of "YYYY-MM-DD" → { name, type: 'gazetted' | 'restricted' }
// Inlined here so the seed route is self-contained and doesn't depend on the
// client-only calendar helper in src/lib/indianHolidays.js.
const INDIAN_HOLIDAYS = {
  // ── 2025 ──
  '2025-01-01': { name: "New Year's Day", type: 'restricted' },
  '2025-01-06': { name: 'Guru Gobind Singh Jayanti', type: 'restricted' },
  '2025-01-14': { name: 'Makar Sankranti / Pongal', type: 'restricted' },
  '2025-01-26': { name: 'Republic Day', type: 'gazetted' },
  '2025-02-12': { name: 'Maha Shivaratri', type: 'gazetted' },
  '2025-02-26': { name: 'Hazrat Ali Birthday', type: 'restricted' },
  '2025-03-14': { name: 'Holi', type: 'gazetted' },
  '2025-03-30': { name: 'Id-ul-Fitr (Eid)', type: 'gazetted' },
  '2025-03-31': { name: 'Idul Fitr Holiday', type: 'restricted' },
  '2025-04-06': { name: 'Ram Navami', type: 'gazetted' },
  '2025-04-10': { name: 'Mahavir Jayanti', type: 'gazetted' },
  '2025-04-14': { name: 'Dr. Ambedkar Jayanti', type: 'gazetted' },
  '2025-04-18': { name: 'Good Friday', type: 'gazetted' },
  '2025-05-01': { name: 'May Day', type: 'restricted' },
  '2025-05-12': { name: 'Buddha Purnima', type: 'gazetted' },
  '2025-06-07': { name: 'Eid ul-Adha (Bakrid)', type: 'gazetted' },
  '2025-07-06': { name: 'Muharram', type: 'gazetted' },
  '2025-08-09': { name: 'Raksha Bandhan', type: 'restricted' },
  '2025-08-15': { name: 'Independence Day', type: 'gazetted' },
  '2025-08-16': { name: 'Janmashtami', type: 'gazetted' },
  '2025-08-27': { name: 'Ganesh Chaturthi', type: 'restricted' },
  '2025-09-05': { name: 'Milad-un-Nabi', type: 'gazetted' },
  '2025-09-22': { name: 'Navratri Begins', type: 'restricted' },
  '2025-10-01': { name: 'Maha Saptami', type: 'restricted' },
  '2025-10-02': { name: 'Maha Ashtami / Gandhi Jayanti', type: 'gazetted' },
  '2025-10-03': { name: 'Maha Navami', type: 'restricted' },
  '2025-10-04': { name: 'Dussehra (Vijaya Dashami)', type: 'gazetted' },
  '2025-10-20': { name: 'Diwali (Deepavali)', type: 'gazetted' },
  '2025-10-21': { name: 'Diwali Holiday / Govardhan Puja', type: 'restricted' },
  '2025-10-22': { name: 'Bhai Dooj', type: 'restricted' },
  '2025-10-23': { name: 'Chhath Puja', type: 'restricted' },
  '2025-11-01': { name: 'Kannada Rajyotsava', type: 'restricted' },
  '2025-11-05': { name: 'Guru Nanak Jayanti', type: 'gazetted' },
  '2025-12-25': { name: 'Christmas', type: 'gazetted' },
  // ── 2026 ──
  '2026-01-01': { name: "New Year's Day", type: 'restricted' },
  '2026-01-14': { name: 'Makar Sankranti / Pongal', type: 'restricted' },
  '2026-01-26': { name: 'Republic Day', type: 'gazetted' },
  '2026-03-01': { name: 'Maha Shivaratri', type: 'gazetted' },
  '2026-03-04': { name: 'Holi', type: 'gazetted' },
  '2026-03-20': { name: 'Id-ul-Fitr (Eid)', type: 'gazetted' },
  '2026-03-26': { name: 'Ram Navami', type: 'gazetted' },
  '2026-03-31': { name: 'Mahavir Jayanti', type: 'gazetted' },
  '2026-04-03': { name: 'Good Friday', type: 'gazetted' },
  '2026-04-14': { name: 'Dr. Ambedkar Jayanti', type: 'gazetted' },
  '2026-05-01': { name: 'May Day / Buddha Purnima', type: 'gazetted' },
  '2026-05-27': { name: 'Eid ul-Adha (Bakrid)', type: 'gazetted' },
  '2026-06-26': { name: 'Muharram', type: 'gazetted' },
  '2026-07-29': { name: 'Raksha Bandhan', type: 'restricted' },
  '2026-08-06': { name: 'Janmashtami', type: 'gazetted' },
  '2026-08-15': { name: 'Independence Day', type: 'gazetted' },
  '2026-08-17': { name: 'Ganesh Chaturthi', type: 'restricted' },
  '2026-08-26': { name: 'Milad-un-Nabi', type: 'gazetted' },
  '2026-09-11': { name: 'Navratri Begins', type: 'restricted' },
  '2026-09-21': { name: 'Maha Ashtami', type: 'restricted' },
  '2026-09-22': { name: 'Maha Navami', type: 'restricted' },
  '2026-09-23': { name: 'Dussehra (Vijaya Dashami)', type: 'gazetted' },
  '2026-10-02': { name: 'Gandhi Jayanti', type: 'gazetted' },
  '2026-10-09': { name: 'Diwali (Deepavali)', type: 'gazetted' },
  '2026-10-10': { name: 'Diwali Holiday / Govardhan Puja', type: 'restricted' },
  '2026-10-11': { name: 'Bhai Dooj', type: 'restricted' },
  '2026-10-12': { name: 'Chhath Puja', type: 'restricted' },
  '2026-10-25': { name: 'Guru Nanak Jayanti', type: 'gazetted' },
  '2026-12-25': { name: 'Christmas', type: 'gazetted' },
  // ── 2027 ──
  '2027-01-01': { name: "New Year's Day", type: 'restricted' },
  '2027-01-14': { name: 'Makar Sankranti / Pongal', type: 'restricted' },
  '2027-01-26': { name: 'Republic Day', type: 'gazetted' },
  '2027-02-18': { name: 'Maha Shivaratri', type: 'gazetted' },
  '2027-03-22': { name: 'Holi', type: 'gazetted' },
  '2027-03-10': { name: 'Id-ul-Fitr (Eid)', type: 'gazetted' },
  '2027-04-14': { name: 'Dr. Ambedkar Jayanti / Ram Navami', type: 'gazetted' },
  '2027-04-19': { name: 'Mahavir Jayanti', type: 'gazetted' },
  '2027-03-26': { name: 'Good Friday', type: 'gazetted' },
  '2027-05-17': { name: 'Eid ul-Adha (Bakrid)', type: 'gazetted' },
  '2027-05-20': { name: 'Buddha Purnima', type: 'gazetted' },
  '2027-06-16': { name: 'Muharram', type: 'gazetted' },
  '2027-08-15': { name: 'Independence Day', type: 'gazetted' },
  '2027-08-25': { name: 'Janmashtami', type: 'gazetted' },
  '2027-10-02': { name: 'Gandhi Jayanti', type: 'gazetted' },
  '2027-10-13': { name: 'Dussehra (Vijaya Dashami)', type: 'gazetted' },
  '2027-10-29': { name: 'Diwali (Deepavali)', type: 'gazetted' },
  '2027-11-14': { name: 'Guru Nanak Jayanti', type: 'gazetted' },
  '2027-12-25': { name: 'Christmas', type: 'gazetted' },
}

// POST /api/holidays/seed — admin-only. Idempotent: skips any (name, date) pair
// that already exists. Inserts the Indian Gazetted / Restricted calendar for
// 2025–2027 as an initial bootstrap. Safe to call multiple times.
export async function POST() {
  try {
    const user = await getAuthUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    if (!isAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const db = forOrg(user.organizationId)

    const rows = Object.entries(INDIAN_HOLIDAYS).map(([dateStr, { name, type }]) => ({
      name,
      date: new Date(dateStr),
      type: type === 'gazetted' ? 'GAZETTED' : 'RESTRICTED',
      locations: ['India'],
      isActive: true,
    }))

    const result = await db.holiday.createMany({
      data: rows,
      skipDuplicates: true,
    })

    return NextResponse.json({ inserted: result.count, attempted: rows.length })
  } catch (err) {
    console.error('POST /api/holidays/seed error:', err)
    return NextResponse.json({ error: err?.message || 'Server error' }, { status: 500 })
  }
}
