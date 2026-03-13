import DashboardShell from '@/components/DashboardShell'

export const metadata = {
  title: 'Team Leader — Bizotic',
}

export default function LeaderLayout({ children }) {
  return <DashboardShell role="team_leader">{children}</DashboardShell>
}
