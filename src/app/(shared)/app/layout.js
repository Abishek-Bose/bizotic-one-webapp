import DashboardShell from '@/components/DashboardShell'

// Shared route group — pages here are accessible to any authenticated user
// whose role holds the relevant permission. The shell auto-derives the role
// from the JWT/auth context so a BDM and an admin both see their own sidebar.
export const metadata = {
  title: 'Bizotic',
}

export default function SharedAppLayout({ children }) {
  return <DashboardShell>{children}</DashboardShell>
}
