'use client'

import Sidebar from './Sidebar'
import Header from './Header'
import ActiveMembers from './ActiveMembers'
import AttendanceCheckIn from './AttendanceCheckIn'
import AutoBreadcrumb from './AutoBreadcrumb'
import { ToastProvider } from './Toast'
import { SidebarProvider, useSidebar } from './SidebarContext'
import { UserProvider, useUser } from './UserContext'
import ThemeCustomizer from './ThemeCustomizer'
import GlobalSearch from './GlobalSearch'
import PlanUsageBadge from './PlanUsageBadge'
import OnboardingChecklist from './OnboardingChecklist'
import WelcomeTour from './WelcomeTour'
import ReminderWatcher from './calendar/ReminderWatcher'
import PrivacyGate from './PrivacyGate'
import SupportSessionBanner from './SupportSessionBanner'
import { Suspense } from 'react'
import { isAdmin } from '@/lib/roles'

function ShellInner({ role: explicitRole, children }) {
  const { user } = useUser()
  const { collapsed, hidden, rightCollapsed } = useSidebar()
  // Pages mounted under the shared /app route space don't pass a role —
  // pick it up from the authenticated user. Falling back to 'admin' keeps
  // the very first paint reasonable while /api/auth/me is still loading.
  const role = explicitRole || user?.role || 'admin'

  return (
    <div className="min-h-screen" style={{ background: 'var(--background)' }}>
      <SupportSessionBanner />
      {!hidden && <Sidebar role={role} />}
      <ActiveMembers />
      <div
        className="transition-all duration-200 max-md:!ml-0 max-md:!mr-0"
        style={{
          marginLeft: hidden ? 0 : collapsed ? 'var(--sidebar-collapsed)' : 'var(--sidebar-width)',
          marginRight: rightCollapsed ? '3rem' : '14rem',
        }}
      >
        <Header user={user} />
        <PlanUsageBadge />
        <OnboardingChecklist />
        {!isAdmin(user) && <AttendanceCheckIn />}
        <main className="p-3 md:p-5 lg:p-6">
          <AutoBreadcrumb />
          {/* useSearchParams() inside PrivacyGate requires a Suspense boundary
              in Next.js 15+ to opt out of static rendering. */}
          <Suspense fallback={null}>
            <PrivacyGate>{children}</PrivacyGate>
          </Suspense>
        </main>
      </div>
      <ThemeCustomizer />
      <GlobalSearch />
      <ReminderWatcher />
      <WelcomeTour />
    </div>
  )
}

export default function DashboardShell({ role, children }) {
  return (
    <ToastProvider>
      <UserProvider>
        <SidebarProvider>
          <ShellInner role={role}>{children}</ShellInner>
        </SidebarProvider>
      </UserProvider>
    </ToastProvider>
  )
}
