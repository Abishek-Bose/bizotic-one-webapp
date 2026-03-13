import DashboardShell from '@/components/DashboardShell'

export const metadata = {
  title: 'BDM — Bizotic',
}

export default function BdmLayout({ children }) {
  return <DashboardShell role="bdm">{children}</DashboardShell>
}
