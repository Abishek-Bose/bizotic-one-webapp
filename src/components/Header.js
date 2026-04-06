'use client'

import Link from 'next/link'
import { Moon, Sun, Users, Search } from 'lucide-react'
import { useTheme } from '@/components/ThemeProvider'
import NotificationBell from '@/components/NotificationBell'
import HeaderClock from '@/components/HeaderClock'

const roleLabels = {
  admin: 'Admin',
  bdm: 'BDM',
  team_leader: 'Team Leader',
  team_member: 'Team Member',
}

const roleProfilePaths = {
  admin: '/admin/profile',
  bdm: '/bdm/profile',
  team_leader: '/leader/profile',
  team_member: '/member/profile',
}

export default function Header({ user }) {
  const profileHref = roleProfilePaths[user?.role] || '#'
  const { theme, toggleTheme } = useTheme()

  return (
    <header
      className="sticky top-0 z-30 flex h-14 items-center justify-between pl-12 pr-3 md:pl-5 md:pr-5"
      style={{
        background: 'var(--topbar-bg)',
        borderBottom: '1px solid var(--sidebar-border)',
      }}
    >
      {/* Left: Clock + Search */}
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <HeaderClock />

        {/* Search bar */}
        <div className="hidden md:flex items-center relative max-w-xs flex-1">
          <Search size={15} className="absolute left-3" style={{ color: 'var(--gray-500)' }} />
          <input
            type="text"
            placeholder="Search..."
            className="form-input pl-9 py-1.5 text-[13px]"
            style={{ background: 'var(--background)' }}
          />
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-1.5 md:gap-2 min-w-0">
        <button
          onClick={() => window.dispatchEvent(new Event('toggle-active-members'))}
          className="rounded-md p-2 transition-colors lg:hidden"
          style={{ color: 'var(--menu-text)' }}
          onMouseEnter={e => { e.currentTarget.style.color = 'var(--primary)'; e.currentTarget.style.background = 'var(--primary-light)' }}
          onMouseLeave={e => { e.currentTarget.style.color = 'var(--menu-text)'; e.currentTarget.style.background = '' }}
          title="Team members"
        >
          <Users size={18} />
        </button>

        <button
          onClick={toggleTheme}
          className="rounded-md p-2 transition-colors"
          style={{ color: 'var(--menu-text)' }}
          onMouseEnter={e => { e.currentTarget.style.color = 'var(--primary)'; e.currentTarget.style.background = 'var(--primary-light)' }}
          onMouseLeave={e => { e.currentTarget.style.color = 'var(--menu-text)'; e.currentTarget.style.background = '' }}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <NotificationBell />

        <span
          className="hidden sm:inline rounded-full px-2.5 py-1 text-[11px] font-medium"
          style={{ background: 'var(--primary-light)', color: 'var(--primary)' }}
        >
          {roleLabels[user?.role] || user?.role}
        </span>

        <div className="mx-0.5 hidden sm:block h-6 w-px" style={{ background: 'var(--sidebar-border)' }} />

        <Link href={profileHref} className="flex items-center gap-2 hover:opacity-80 transition-opacity min-w-0">
          <span className="hidden md:inline truncate max-w-[120px] lg:max-w-none text-[13px] font-medium" style={{ color: 'var(--foreground)' }}>
            {user?.name}
          </span>
          {user?.profilePicture ? (
            <img
              src={user.profilePicture}
              alt={user.name}
              className="h-8 w-8 rounded-full object-cover"
              style={{ border: '2px solid var(--sidebar-border)' }}
            />
          ) : (
            <div
              className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold text-white"
              style={{ background: 'var(--primary)' }}
            >
              {user?.name?.charAt(0)?.toUpperCase()}
            </div>
          )}
        </Link>
      </div>
    </header>
  )
}
