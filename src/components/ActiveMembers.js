'use client'

import { useState, useEffect, useCallback } from 'react'
import { Users, ChevronRight, ArrowLeftToLine, ArrowRightToLine } from 'lucide-react'
import { useSidebar } from './SidebarContext'
import { useUser } from './UserContext'

const ROLE_ORDER = ['admin', 'sub-admin', 'bdm', 'team_leader', 'team_member']

const ROLE_LABELS = {
  admin: 'Admin',
  'sub-admin': 'Sub-Admin',
  bdm: 'BDM',
  team_leader: 'Team Leader',
  team_member: 'Member',
}

export default function ActiveMembers() {
  const [allUsers, setAllUsers] = useState([])
  const { rightCollapsed: collapsed, toggleRightCollapsed } = useSidebar()
  const { user: currentUser } = useUser()
  const [loading, setLoading] = useState(true)
  const [mobileOpen, setMobileOpen] = useState(false)

  // Filter the current user out — seeing yourself in your own team panel
  // is redundant, and on collapsed layouts the avatar can visually crowd
  // the left sidebar's Sign out button.
  const users = allUsers.filter(u => u.id !== currentUser?.id)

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
      setAllUsers(data.users || [])
    } catch {
      // silently fail
    } finally {
      setLoading(false)
    }
  }, [])

  // Presence is now driven by a long-lived SSE stream — the connection itself
  // is the heartbeat. Connection alive = online. Connection drop (tab close,
  // sleep, network loss) = offline within ~30s. No more setInterval polling.
  useEffect(() => {
    if (typeof EventSource === 'undefined') return
    let source
    let backoff = null
    function open() {
      source = new EventSource('/api/presence/stream')
      source.onopen = () => { /* connected */ }
      source.onerror = () => {
        source?.close()
        // EventSource auto-reconnects, but on hard failure (e.g. 401) it
        // stops. Schedule our own retry with linear backoff capped at 30s.
        if (!backoff) {
          backoff = setTimeout(() => { backoff = null; open() }, 5000)
        }
      }
    }
    open()
    return () => {
      if (backoff) clearTimeout(backoff)
      source?.close()
    }
  }, [])

  // Refresh the visible roster periodically so other people's online/offline
  // changes show up. The presence is now real-time on the server side; the
  // poll is just a UI refresh and can be slower than before.
  useEffect(() => {
    fetchUsers()
    // Was 30s. Presence is already real-time via the SSE stream — this poll
    // is just a UI refresh fallback so 2 min is plenty and saves ~75% of
    // /api/users/online invocations on the Vercel function counter.
    const interval = setInterval(fetchUsers, 2 * 60 * 1000)
    return () => clearInterval(interval)
  }, [fetchUsers])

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
        <aside
          className={`fixed right-0 top-0 z-50 h-screen transition-transform duration-200 w-56 lg:z-30 lg:translate-x-0 ${mobileOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'} hidden lg:block`}
          style={{ background: 'var(--card-bg)', borderLeft: '1px solid var(--sidebar-border)' }}
        >
          <div className="flex h-14 items-center justify-between px-3" style={{ borderBottom: '1px solid var(--sidebar-border)' }}>
            <div className="h-4 w-20 rounded animate-pulse" style={{ background: 'var(--gray-100)' }} />
          </div>
          <div className="p-3 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full animate-pulse" style={{ background: 'var(--gray-100)' }} />
                <div className="h-3 w-24 rounded animate-pulse" style={{ background: 'var(--gray-100)' }} />
              </div>
            ))}
          </div>
        </aside>
      </>
    )
  }

  return (
    <>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-black/30 lg:hidden" onClick={() => setMobileOpen(false)} />
      )}
      <aside
        className={`fixed right-0 top-0 z-50 h-screen transition-all duration-200 lg:z-30 lg:translate-x-0 ${mobileOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'} ${collapsed ? 'w-12' : 'w-56'}`}
        style={{ background: 'var(--card-bg)', borderLeft: '1px solid var(--sidebar-border)' }}
      >
        {/* Header */}
        <div
          className="flex h-14 items-center justify-between"
          style={{
            padding: collapsed ? '0 10px' : '0 15px',
            borderBottom: '1px solid var(--sidebar-border)',
          }}
        >
          {!collapsed && (
            <div className="flex items-center gap-2">
              <Users size={16} style={{ color: 'var(--menu-text)' }} />
              <span className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>Team</span>
              <span className="badge badge-success text-[10px] font-bold">{totalOnline}</span>
            </div>
          )}

          {/* Inline collapse toggle — ghost button matching the left sidebar */}
          <button
            onClick={toggleRightCollapsed}
            className="hidden lg:inline-flex items-center justify-center rounded-md transition-colors"
            style={{
              width: 28,
              height: 28,
              color: 'var(--gray-500)',
              background: 'transparent',
              marginLeft: collapsed ? 0 : 'auto',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'var(--primary-light)'; e.currentTarget.style.color = 'var(--primary)' }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--gray-500)' }}
            title={collapsed ? 'Expand' : 'Collapse'}
          >
            {collapsed ? <ArrowLeftToLine size={16} /> : <ArrowRightToLine size={16} />}
          </button>

          {/* Mobile close */}
          <button
            onClick={() => setMobileOpen(false)}
            className="rounded p-1 lg:hidden ml-auto"
            style={{ color: 'var(--menu-text)' }}
          >
            <ChevronRight size={18} />
          </button>
        </div>

        {/* Collapsed view */}
        {collapsed && (
          <div className="flex flex-col items-center gap-2 py-3">
            {users.filter(u => u.isOnline).slice(0, 12).map(u => (
              <div key={u.id} className="relative" title={`${u.name} (Online)`}>
                {u.profilePicture ? (
                  <img src={u.profilePicture} alt={u.name} className="h-7 w-7 rounded-full object-cover" />
                ) : (
                  <div
                    className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold"
                    style={{ background: 'var(--gray-100)', color: 'var(--gray-500)' }}
                  >
                    {u.name?.charAt(0)?.toUpperCase()}
                  </div>
                )}
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full" style={{ background: 'var(--success)', border: '2px solid var(--card-bg)' }} />
              </div>
            ))}
            {users.filter(u => !u.isOnline).slice(0, 5).map(u => (
              <div key={u.id} className="relative opacity-50" title={`${u.name} (Offline)`}>
                {u.profilePicture ? (
                  <img src={u.profilePicture} alt={u.name} className="h-7 w-7 rounded-full object-cover" />
                ) : (
                  <div
                    className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold"
                    style={{ background: 'var(--gray-100)', color: 'var(--gray-500)' }}
                  >
                    {u.name?.charAt(0)?.toUpperCase()}
                  </div>
                )}
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full" style={{ background: 'var(--gray-300)', border: '2px solid var(--card-bg)' }} />
              </div>
            ))}
          </div>
        )}

        {/* Expanded view */}
        {!collapsed && (
          <div className="overflow-y-auto h-[calc(100vh-3.5rem)] py-2">
            {groupedByRole.map((group, idx) => (
              <div key={group.role}>
                {idx > 0 && (
                  <hr className="mx-3 my-2" style={{ borderColor: 'var(--sidebar-border)' }} />
                )}
                <div className="px-3 pb-1">
                  <p className="section-label" style={{ padding: '4px 0 6px' }}>
                    {group.label}
                    <span style={{ color: 'var(--gray-300)', marginLeft: 4 }}>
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
              <div className="px-3 py-6 text-center text-xs" style={{ color: 'var(--gray-500)' }}>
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
    <div
      className={`flex items-center gap-2.5 rounded-md px-2 py-1.5 transition-colors ${!isOnline ? 'opacity-50' : ''}`}
      onMouseEnter={e => e.currentTarget.style.background = 'var(--primary-light)'}
      onMouseLeave={e => e.currentTarget.style.background = ''}
    >
      <div className="relative shrink-0">
        {user.profilePicture ? (
          <img src={user.profilePicture} alt={user.name} className="h-8 w-8 rounded-full object-cover" />
        ) : (
          <div
            className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold"
            style={{ background: 'var(--gray-100)', color: 'var(--gray-500)' }}
          >
            {user.name?.charAt(0)?.toUpperCase()}
          </div>
        )}
        <span
          className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full"
          style={{ background: isOnline ? 'var(--success)' : 'var(--gray-300)', border: '2px solid var(--card-bg)' }}
        />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium" style={{ color: 'var(--foreground)' }}>{user.name}</p>
        {!isOnline && lastSeenText && (
          <p className="text-xs" style={{ color: 'var(--gray-500)' }}>{lastSeenText}</p>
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
