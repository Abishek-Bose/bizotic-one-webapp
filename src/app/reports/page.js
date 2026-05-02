import { redirect } from 'next/navigation'
import { getAuthUser } from '@/lib/auth'
import { reportsLink } from '@/lib/notificationLinks'

// Compatibility redirect for legacy /reports?box=... notification links.
// The actual report pages live under each role group (/admin/reports,
// /bdm/reports, etc.). Old notifications were created with a top-level
// /reports link that 404'd; this page sends users to the right place.
export default async function ReportsRedirect({ searchParams }) {
  const user = await getAuthUser()
  if (!user) redirect('/login')
  const sp = await searchParams
  const box = sp?.box === 'sent' ? 'sent' : 'inbox'
  const id = typeof sp?.id === 'string' ? sp.id : undefined
  redirect(reportsLink(user.role, box, id))
}
