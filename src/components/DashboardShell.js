'use client'

import { useState, useEffect, useCallback } from 'react'
import Sidebar from './Sidebar'
import Header from './Header'
import ActiveMembers from './ActiveMembers'
import AttendanceCheckIn from './AttendanceCheckIn'
import { ToastProvider } from './Toast'
import { SidebarProvider, useSidebar } from './SidebarContext'
import ThemeCustomizer from './ThemeCustomizer'
import GlobalSearch from './GlobalSearch'
import ReminderWatcher from './calendar/ReminderWatcher'

function ShellInner({ role, children }) {
  const [user, setUser] = useState(null)
  const { collapsed, hidden } = useSidebar()

  const fetchUser = useCallback(() => {
    fetch('/api/auth/me')
      .then(res => res.json())
      .then(data => setUser(data.user))
      .catch(() => {})
  }, [])

  useEffect(() => {
    fetchUser()
  }, [fetchUser])

  useEffect(() => {
    function handleProfileUpdate() {
      fetchUser()
    }
    window.addEventListener('profile-updated', handleProfileUpdate)
    return () => window.removeEventListener('profile-updated', handleProfileUpdate)
  }, [fetchUser])

  return (
    <div className="min-h-screen" style={{ background: 'var(--background)' }}>
      {!hidden && <Sidebar role={role} />}
      <ActiveMembers />
      <div
        className="transition-all duration-200 lg:mr-56 max-md:!ml-0"
        style={{ marginLeft: hidden ? 0 : collapsed ? 'var(--sidebar-collapsed)' : 'var(--sidebar-width)' }}
      >
        <Header user={user} />
        <AttendanceCheckIn />
        <main className="p-3 md:p-5 lg:p-6">
          {children}
        </main>
      </div>
      <ThemeCustomizer />
      <GlobalSearch />
      <ReminderWatcher />
    </div>
  )
}

export default function DashboardShell({ role, children }) {
  return (
    <ToastProvider>
      <SidebarProvider>
        <ShellInner role={role}>{children}</ShellInner>
      </SidebarProvider>
    </ToastProvider>
  )
}
