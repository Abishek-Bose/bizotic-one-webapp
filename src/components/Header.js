'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Moon, Sun, Users, Search, Maximize, Minimize, LayoutGrid, MessageSquare, Command } from 'lucide-react'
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

// Reusable topbar icon button style — matches reference: 38x38, 5px radius, border, shadow
const topbarBtnStyle = {
  width: 38,
  height: 38,
  borderRadius: 5,
  border: '1px solid var(--border-color)',
  boxShadow: '0px 4px 4px 0px rgba(219,219,219,0.25)',
  color: 'var(--foreground)',
  background: 'transparent',
}

const topbarBtnHover = {
  background: 'var(--gray-100)',
  borderColor: 'var(--gray-100)',
}

function TopbarBtn({ children, onClick, title, className = '' }) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={`flex items-center justify-center transition-all ${className}`}
      style={topbarBtnStyle}
      onMouseEnter={e => { Object.assign(e.currentTarget.style, topbarBtnHover) }}
      onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'var(--border-color)' }}
    >
      {children}
    </button>
  )
}

export default function Header({ user }) {
  const profileHref = roleProfilePaths[user?.role] || '#'
  const { theme, toggleTheme } = useTheme()
  const [isFullscreen, setIsFullscreen] = useState(false)

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen()
      setIsFullscreen(true)
    } else {
      document.exitFullscreen()
      setIsFullscreen(false)
    }
  }

  return (
    <header
      className="sticky top-0 z-30 flex items-center justify-between pl-12 pr-3 md:pl-5 md:pr-5"
      style={{
        background: 'var(--topbar-bg)',
        borderBottom: '1px solid var(--border-color)',
        minHeight: 'var(--topbar-height)',
        transition: 'all 0.5s ease',
      }}
    >
      {/* Left: Search */}
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <HeaderClock />

        {/* Search bar — matches reference: 38px height, border, shadow, keyboard shortcut icon */}
        <div className="hidden md:flex items-center relative" style={{ width: 200 }}>
          <input
            type="text"
            placeholder="Search Keyword"
            className="w-full pr-9"
            style={{
              height: 38,
              fontSize: 14,
              padding: '0 36px 0 12px',
              background: 'transparent',
              color: 'var(--foreground)',
              border: '1px solid var(--border-color)',
              borderRadius: 6,
              boxShadow: '0px 4px 4px 0px rgba(219,219,219,0.25)',
              outline: 'none',
            }}
          />
          <div
            className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center justify-center"
            style={{
              width: 22,
              height: 22,
              borderRadius: 4,
              background: 'var(--background)',
              color: 'var(--gray-500)',
            }}
          >
            <Command size={12} />
          </div>
        </div>
      </div>

      {/* Right: Icon buttons + separator + user avatar */}
      <div className="flex items-center gap-2 min-w-0">
        {/* Fullscreen toggle */}
        <TopbarBtn onClick={toggleFullscreen} title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'} className="hidden md:flex">
          {isFullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
        </TopbarBtn>

        {/* Dark mode toggle */}
        <TopbarBtn onClick={toggleTheme} title={theme === 'dark' ? 'Light mode' : 'Dark mode'}>
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </TopbarBtn>

        {/* Apps / Grid */}
        <TopbarBtn
          onClick={() => window.dispatchEvent(new Event('toggle-active-members'))}
          title="Team members"
        >
          <LayoutGrid size={18} />
        </TopbarBtn>

        {/* Chat shortcut */}
        <TopbarBtn
          onClick={() => {
            const role = user?.role
            const base = role === 'admin' ? '/admin' : role === 'bdm' ? '/bdm' : role === 'team_leader' ? '/leader' : '/member'
            window.location.href = `${base}/chat`
          }}
          title="Chat"
          className="hidden sm:flex"
        >
          <MessageSquare size={18} />
        </TopbarBtn>

        {/* Notifications */}
        <NotificationBell />

        {/* Separator */}
        <div
          className="hidden sm:block"
          style={{
            width: 1,
            height: 20,
            background: 'var(--border-color)',
            margin: '0 4px',
          }}
        />

        {/* User avatar */}
        <Link
          href={profileHref}
          className="relative flex items-center gap-2.5 transition-opacity hover:opacity-80 min-w-0"
        >
          <div className="relative">
            {user?.profilePicture ? (
              <img
                src={user.profilePicture}
                alt={user?.name}
                className="rounded-full object-cover"
                style={{ width: 38, height: 38, border: '2px solid var(--border-color)' }}
              />
            ) : (
              <div
                className="flex items-center justify-center rounded-full text-sm font-semibold text-white"
                style={{ width: 38, height: 38, background: 'var(--primary)' }}
              >
                {user?.name?.charAt(0)?.toUpperCase()}
              </div>
            )}
            {/* Online dot */}
            <span
              className="absolute"
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: 'var(--success)',
                border: '2px solid var(--topbar-bg)',
                bottom: 1,
                right: 1,
              }}
            />
          </div>
        </Link>
      </div>
    </header>
  )
}
