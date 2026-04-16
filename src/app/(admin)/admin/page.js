import { redirect } from 'next/navigation'

// Bare /admin has no dedicated content — send users to the dashboard.
export default function AdminIndexPage() {
  redirect('/admin/dashboard')
}
