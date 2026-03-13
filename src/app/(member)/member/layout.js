import DashboardShell from '@/components/DashboardShell'

export const metadata = {
  title: 'Team Member — Bizotic',
}

export default function MemberLayout({ children }) {
  return <DashboardShell role="team_member">{children}</DashboardShell>
}
