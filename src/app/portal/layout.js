export const metadata = {
  title: 'Client Portal — Bizotic',
}

// Minimal, self-contained shell for the client portal — deliberately NOT the
// staff DashboardShell. Authenticated pages render their own <PortalNav/>.
export default function PortalLayout({ children }) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {children}
    </div>
  )
}
