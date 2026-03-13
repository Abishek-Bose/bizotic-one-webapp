import DashboardShell from '@/components/DashboardShell'

export const metadata = {
  title: 'Admin — Bizotic',
}

export default function AdminLayout({ children }) {
  return <DashboardShell role="admin">{children}</DashboardShell>
}
