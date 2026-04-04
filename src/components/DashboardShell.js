'use client'

import { useState, useEffect, useCallback } from 'react'
import Sidebar from './Sidebar'
import Header from './Header'
import ActiveMembers from './ActiveMembers'
import AttendanceCheckIn from './AttendanceCheckIn'
import { ToastProvider } from './Toast'

export default function DashboardShell({ role, children }) {
  const [user, setUser] = useState(null)

  const fetchUser = useCallback(() => {
    fetch('/api/auth/me')
      .then(res => res.json())
      .then(data => setUser(data.user))
      .catch(() => {})
  }, [])

  useEffect(() => {
    fetchUser()
  }, [fetchUser])

  // Listen for profile updates from child components
  useEffect(() => {
    function handleProfileUpdate() {
      fetchUser()
    }
    window.addEventListener('profile-updated', handleProfileUpdate)
    return () => window.removeEventListener('profile-updated', handleProfileUpdate)
  }, [fetchUser])

  return (
    <ToastProvider>
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
        <Sidebar role={role} />
        <ActiveMembers />
        <div className="md:ml-56 lg:mr-56">
          <Header user={user} />
          <AttendanceCheckIn />
          <main className="p-3 md:p-4 lg:p-6">
            {children}
          </main>
        </div>
      </div>
    </ToastProvider>
  )
}
