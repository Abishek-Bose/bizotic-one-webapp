'use client'

import { useState, useEffect, useCallback } from 'react'
import Sidebar from './Sidebar'
import Header from './Header'
import ActiveMembers from './ActiveMembers'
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
        <div className="lg:ml-56 lg:mr-56">
          <Header user={user} />
          <main className="p-4 pt-14 lg:p-6 lg:pt-6">
            {children}
          </main>
        </div>
      </div>
    </ToastProvider>
  )
}
