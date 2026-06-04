'use client'

import { useState, useEffect } from 'react'
import { Users, ChevronRight, ArrowLeftToLine, ArrowRightToLine } from 'lucide-react'
import { useSidebar } from './SidebarContext'
import { useUser } from './UserContext'
import { getPusherClient } from '@/lib/pusherClient'
import { TEAM_PRESENCE_CHANNEL } from '@/lib/pusherChannels'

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
  // Live set of online user IDs — driven entirely by the Pusher presence
  // channel. Replaces the old SSE stream + DB isOnline column, which held
  // a Vercel function open for the whole session.
  const [onlineIds, setOnlineIds] = useState(() => new Set())
  const { rightCollapsed: collapsed, toggleRightCollapsed } = useSidebar()
  const { user: currentUser } = useUser()
  const [loading, setLoading] = useState(true)
  const [mobileOpen, setMobileOpen] = useState(false)

  // Roster minus the current user (seeing yourself in your own team panel
  // is redundant), decorated with live online status from Pusher. Every
  // downstream consumer reads `users` so the rest of the component is
  // unchanged from the SSE version.
  const users = allUsers
    .filter(u => u.id !== currentUser?.id)
    .map(u => ({ ...u, isOnline: onlineIds.has(u.id) }))

  useEffect(() => {
    function handleToggle() {
      setMobileOpen(prev => !prev)
    }
    window.addEventListener('toggle-active-members', handleToggle)
    return () => window.removeEventListener('toggle-active-members', handleToggle)
  }, [])

  // Fetch the full roster once. It changes rarely (a new hire or a
  // deactivation), so no polling — the Pusher presence channel below
  // supplies the live online/offline overlay in real time.
  useEffect(() => {
    let cancelled = false
    fetch('/api/users/online')
      .then(r => (r.ok ? r.json() : { users: [] }))
      .then(d => { if (!cancelled) setAllUsers(d.users || []) })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  // Subscribe to the team presence channel. Pusher tracks who's connected,
  // so member_added / member_removed events keep `onlineIds` in sync with
  // zero polling and zero server function time after the auth handshake.
  useEffect(() => {
    const pusher = getPusherClient()
    if (!pusher) return
    const channel = pusher.subscribe(TEAM_PRESENCE_CHANNEL)

    channel.bind('pusher:subscription_succeeded', (members) => {
      const ids = new Set()
      members.each((m) => ids.add(m.id))
      setOnlineIds(ids)
    })
    channel.bind('pusher:member_added', (m) => {
      setOnlineIds((prev) => {
        const next = new Set(prev)
        next.add(m.id)
        return next
      })
    })
    channel.bind('pusher:member_removed', (m) => {
      setOnlineIds((prev) => {
        const next = new Set(prev)
        next.delete(m.id)
        return next
      })
    })

    return () => {
      channel.unbind_all()
      pusher.unsubscribe(TEAM_PRESENCE_CHANNEL)
    }
  }, [])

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
          data-sidebar
          className={`fixed right-0 top-0 z-50 h-screen transition-transform duration-200 w-56 lg:z-30 lg:translate-x-0 ${mobileOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'} hidden lg:block`}
          style={{ background: 'var(--sidebar-bg)', borderLeft: '1px solid var(--sidebar-border)' }}
        >
          <div className="flex h-14 items-center justify-between px-3" style={{ borderBottom: '1px solid var(--sidebar-border)' }}>
            <div className="h-4 w-20 rounded animate-pulse" style={{ background: 'var(--gray-100)' }} />
          </div>
          <div className="p-3 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="size-8 rounded-full animate-pulse" style={{ background: 'var(--gray-100)' }} />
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
        data-sidebar
        className={`fixed right-0 top-0 z-50 h-screen transition-all duration-200 lg:z-30 lg:translate-x-0 ${mobileOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'} ${collapsed ? 'w-12' : 'w-56'}`}
        style={{ background: 'var(--sidebar-bg)', borderLeft: '1px solid var(--sidebar-border)' }}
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
              <Users size={16} style={{ color: 'var(--sidebar-text, var(--menu-text))' }} />
              <span className="text-sm font-semibold" style={{ color: 'var(--sidebar-text, var(--foreground))' }}>Team</span>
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
              color: 'var(--sidebar-text-dim, var(--gray-500))',
              background: 'transparent',
              marginLeft: collapsed ? 0 : 'auto',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'var(--primary-light)'; e.currentTarget.style.color = 'var(--primary)' }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--sidebar-text-dim, var(--gray-500))' }}
            title={collapsed ? 'Expand' : 'Collapse'}
          >
            {collapsed ? <ArrowLeftToLine size={16} /> : <ArrowRightToLine size={16} />}
          </button>

          {/* Mobile close */}
          <button
            onClick={() => setMobileOpen(false)}
            className="rounded p-1 lg:hidden ml-auto"
            style={{ color: 'var(--sidebar-text, var(--menu-text))' }}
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
                  <img src={u.profilePicture} alt={u.name} className="size-7 rounded-full object-cover" />
                ) : (
                  <div
                    className="flex size-7 items-center justify-center rounded-full text-xs font-bold"
                    style={{ background: 'var(--gray-100)', color: 'var(--sidebar-text-dim, var(--gray-500))' }}
                  >
                    {u.name?.charAt(0)?.toUpperCase()}
                  </div>
                )}
                <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full" style={{ background: 'var(--success)', border: '2px solid var(--card-bg)' }} />
              </div>
            ))}
            {users.filter(u => !u.isOnline).slice(0, 5).map(u => (
              <div key={u.id} className="relative opacity-50" title={`${u.name} (Offline)`}>
                {u.profilePicture ? (
                  <img src={u.profilePicture} alt={u.name} className="size-7 rounded-full object-cover" />
                ) : (
                  <div
                    className="flex size-7 items-center justify-center rounded-full text-xs font-bold"
                    style={{ background: 'var(--gray-100)', color: 'var(--sidebar-text-dim, var(--gray-500))' }}
                  >
                    {u.name?.charAt(0)?.toUpperCase()}
                  </div>
                )}
                <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full" style={{ background: 'var(--gray-300)', border: '2px solid var(--card-bg)' }} />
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
                  <p className="section-label" style={{ padding: '4px 0 6px', color: 'var(--sidebar-text-dim, var(--gray-500))' }}>
                    {group.label}
                    <span style={{ color: 'var(--sidebar-text-dim, var(--gray-300))', marginLeft: 4 }}>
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
              <div className="px-3 py-6 text-center text-xs" style={{ color: 'var(--sidebar-text-dim, var(--gray-500))' }}>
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
          <img src={user.profilePicture} alt={user.name} className="size-8 rounded-full object-cover" />
        ) : (
          <div
            className="flex size-8 items-center justify-center rounded-full text-xs font-bold"
            style={{ background: 'var(--gray-100)', color: 'var(--sidebar-text-dim, var(--gray-500))' }}
          >
            {user.name?.charAt(0)?.toUpperCase()}
          </div>
        )}
        <span
          className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full"
          style={{ background: isOnline ? 'var(--success)' : 'var(--gray-300)', border: '2px solid var(--card-bg)' }}
        />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium" style={{ color: 'var(--sidebar-text, var(--foreground))' }}>{user.name}</p>
        {!isOnline && lastSeenText && (
          <p className="text-xs" style={{ color: 'var(--sidebar-text-dim, var(--gray-500))' }}>{lastSeenText}</p>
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
