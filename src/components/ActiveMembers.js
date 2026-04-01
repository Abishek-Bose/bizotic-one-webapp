'use client'

import { useState, useEffect, useCallback } from 'react'
import { Users, ChevronRight, ChevronLeft } from 'lucide-react'

const ROLE_ORDER = ['admin', 'bdm', 'team_leader', 'team_member']

const ROLE_LABELS = {
  admin: 'Admin',
  bdm: 'BDM',
  team_leader: 'Team Leader',
  team_member: 'Member',
}

export default function ActiveMembers() {
  const [users, setUsers] = useState([])
  const [collapsed, setCollapsed] = useState(false)
  const [loading, setLoading] = useState(true)
  const [mobileOpen, setMobileOpen] = useState(false)

  // Listen for toggle event from header
  useEffect(() => {
    function handleToggle() {
      setMobileOpen(prev => !prev)
    }
    window.addEventListener('toggle-active-members', handleToggle)
    return () => window.removeEventListener('toggle-active-members', handleToggle)
  }, [])

  const fetchUsers = useCallback(async () => {
    try {
      const res = await fetch('/api/users/online')
      const data = await res.json()
      setUsers(data.users || [])
    } catch {
      // silently fail
    } finally {
      setLoading(false)
    }
  }, [])

  // Send heartbeat every 1 minute
  useEffect(() => {
    function sendHeartbeat() {
      fetch('/api/auth/heartbeat', { method: 'POST' }).catch(() => {})
    }

    sendHeartbeat()
    const interval = setInterval(sendHeartbeat, 60 * 1000)
    return () => clearInterval(interval)
  }, [])

  // Fetch online users every 30 seconds
  useEffect(() => {
    fetchUsers()
    const interval = setInterval(fetchUsers, 30 * 1000)
    return () => clearInterval(interval)
  }, [fetchUsers])

  // Mark offline on tab close / navigate away
  useEffect(() => {
    function handleBeforeUnload() {
      navigator.sendBeacon('/api/auth/heartbeat', '')
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [])

  // Group users by role
  const groupedByRole = ROLE_ORDER.map(role => ({
    role,
    label: ROLE_LABELS[role],
    online: users.filter(u => u.role === role && u.isOnline),
    offline: users.filter(u => u.role === role && !u.isOnline),
  })).filter(g => g.online.length > 0 || g.offline.length > 0)

  const totalOnline = users.filter(u => u.isOnline).length

  if (loading && users.length === 0) {
    return (
      <>
        {mobileOpen && (
          <div className="fixed inset-0 z-40 bg-black/30 lg:hidden" onClick={() => setMobileOpen(false)} />
        )}
        <aside className={`fixed right-0 top-0 z-50 h-screen border-l border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 transition-transform duration-200 w-56 lg:z-30 lg:translate-x-0 ${mobileOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'} hidden lg:block`}>
          <div className="flex h-14 items-center justify-between border-b border-zinc-200 dark:border-zinc-800 px-3">
            <div className="h-4 w-20 rounded bg-zinc-200 dark:bg-zinc-700 animate-pulse" />
          </div>
          <div className="p-3 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-zinc-200 dark:bg-zinc-700 animate-pulse" />
                <div className="h-3 w-24 rounded bg-zinc-200 dark:bg-zinc-700 animate-pulse" />
              </div>
            ))}
          </div>
        </aside>
      </>
    )
  }

  return (
    <>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-black/30 lg:hidden" onClick={() => setMobileOpen(false)} />
      )}
    <aside className={`fixed right-0 top-0 z-50 h-screen border-l border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 transition-all duration-200 lg:z-30 lg:translate-x-0 ${mobileOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'} ${collapsed ? 'w-12' : 'w-56'}`}>
      {/* Header */}
      <div className="flex h-14 items-center justify-between border-b border-zinc-200 dark:border-zinc-800 px-3">
        {!collapsed && (
          <div className="flex items-center gap-2">
            <Users size={16} className="text-zinc-500 dark:text-zinc-400" />
            <span className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">Team</span>
            <span className="rounded-full bg-green-100 dark:bg-green-900 px-1.5 py-0.5 text-xs font-bold text-green-700 dark:text-green-300">
              {totalOnline}
            </span>
          </div>
        )}
        <div className="flex items-center gap-1">
          <button
            onClick={() => setMobileOpen(false)}
            className="rounded p-1 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-700 dark:hover:text-zinc-300 lg:hidden"
          >
            <ChevronRight size={16} />
          </button>
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="rounded p-1 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-700 dark:hover:text-zinc-300 hidden lg:block"
          >
            {collapsed ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
          </button>
        </div>
      </div>

      {/* Collapsed: just show online avatars */}
      {collapsed && (
        <div className="flex flex-col items-center gap-2 py-3">
          {users.filter(u => u.isOnline).slice(0, 12).map(u => (
            <div key={u.id} className="relative" title={`${u.name} (Online)`}>
              {u.profilePicture ? (
                <img src={u.profilePicture} alt={u.name} className="h-7 w-7 rounded-full object-cover" />
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-200 dark:bg-zinc-700 text-xs font-bold text-zinc-600 dark:text-zinc-300">
                  {u.name?.charAt(0)?.toUpperCase()}
                </div>
              )}
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white dark:border-zinc-950 bg-green-500" />
            </div>
          ))}
          {users.filter(u => !u.isOnline).slice(0, 5).map(u => (
            <div key={u.id} className="relative opacity-50" title={`${u.name} (Offline)`}>
              {u.profilePicture ? (
                <img src={u.profilePicture} alt={u.name} className="h-7 w-7 rounded-full object-cover" />
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-200 dark:bg-zinc-700 text-xs font-bold text-zinc-600 dark:text-zinc-300">
                  {u.name?.charAt(0)?.toUpperCase()}
                </div>
              )}
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white dark:border-zinc-950 bg-zinc-400" />
            </div>
          ))}
        </div>
      )}

      {/* Expanded: grouped by role */}
      {!collapsed && (
        <div className="overflow-y-auto h-[calc(100vh-3.5rem)] py-2">
          {groupedByRole.map((group, idx) => (
            <div key={group.role}>
              {idx > 0 && (
                <hr className="mx-3 my-2 border-zinc-100 dark:border-zinc-800" />
              )}
              <div className="px-3 pb-1">
                <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {group.label}
                  <span className="ml-1 text-zinc-400 dark:text-zinc-500">
                    ({group.online.length}/{group.online.length + group.offline.length})
                  </span>
                </p>
                <div className="space-y-0.5">
                  {group.online.map(u => (
                    <UserRow key={u.id} user={u} isOnline={true} />
                  ))}
                  {group.offline.map(u => (
                    <UserRow key={u.id} user={u} isOnline={false} />
                  ))}
                </div>
              </div>
            </div>
          ))}

          {users.length === 0 && (
            <div className="px-3 py-6 text-center text-xs text-zinc-400 dark:text-zinc-500">
              No team members
            </div>
          )}
        </div>
      )}
    </aside>
    </>
  )
}

function UserRow({ user, isOnline }) {
  const lastSeenText = user.lastSeen ? getTimeSince(new Date(user.lastSeen)) : ''

  return (
    <div className={`flex items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50 ${!isOnline ? 'opacity-50' : ''}`}>
      <div className="relative shrink-0">
        {user.profilePicture ? (
          <img src={user.profilePicture} alt={user.name} className="h-8 w-8 rounded-full object-cover" />
        ) : (
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-200 dark:bg-zinc-700 text-xs font-bold text-zinc-600 dark:text-zinc-300">
            {user.name?.charAt(0)?.toUpperCase()}
          </div>
        )}
        <span className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white dark:border-zinc-950 ${isOnline ? 'bg-green-500' : 'bg-zinc-400'}`} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">{user.name}</p>
        {!isOnline && lastSeenText && (
          <p className="text-xs text-zinc-400 dark:text-zinc-500">{lastSeenText}</p>
        )}
      </div>
    </div>
  )
}

function getTimeSince(date) {
  const seconds = Math.floor((new Date() - date) / 1000)
  if (seconds < 60) return 'just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}
