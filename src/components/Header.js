'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { Maximize, Minimize, Command, LogOut, UserCircle, Settings, Search } from 'lucide-react'
import { useTheme } from '@/components/ThemeProvider'
import NotificationBell from '@/components/NotificationBell'
import SupportButton from '@/components/SupportButton'
import HeaderClock from '@/components/HeaderClock'
import { isAdmin } from '@/lib/roles'
const roleLabels = {
  admin: 'Admin',
  'sub-admin': 'Sub-Admin',
  bdm: 'BDM',
  team_leader: 'Team Leader',
  team_member: 'Team Member',
}

const roleProfilePaths = {
  admin: '/admin/profile',
  'sub-admin': '/admin/profile',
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
  const [gridOpen, setGridOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const gridDropdownRef = useRef(null)
  const profileDropdownRef = useRef(null)

  useEffect(() => {
    function handleClickOutside(e) {
      if (gridDropdownRef.current && !gridDropdownRef.current.contains(e.target)) setGridOpen(false)
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(e.target)) setProfileOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  async function handleLogout() {
    await fetch('/api/attendance/check-out', { method: 'POST' }).catch(() => {})
    await fetch('/api/auth/logout', { method: 'POST' })
    window.location.href = '/login?logout=1'
  }

  const settingsHref = isAdmin(user) ? '/admin/company-settings' : profileHref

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
      data-topbar
      className="sticky top-0 z-30 flex items-center justify-between pl-12 pr-3 md:pl-5 md:pr-5"
      style={{
        background: 'var(--topbar-bg, var(--card-bg))',
        borderBottom: '1px solid var(--border-color)',
        minHeight: 'var(--topbar-height)',
        transition: 'all 0.5s ease',
      }}
    >
      {/* Left: Search */}
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <HeaderClock />

        {/* Mobile-only search trigger — full search bar is hidden below md
            so we surface a small icon button that opens the same modal. */}
        <button
          onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }))}
          className="md:hidden flex items-center justify-center transition-colors"
          style={{
            width: 38,
            height: 38,
            borderRadius: 5,
            border: '1px solid var(--border-color)',
            color: 'var(--foreground)',
            background: 'transparent',
          }}
          onMouseEnter={e => { e.currentTarget.style.background = 'var(--gray-100)'; e.currentTarget.style.borderColor = 'var(--gray-100)' }}
          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'var(--border-color)' }}
          title="Search"
          aria-label="Search"
        >
          <Search size={18} />
        </button>

        {/* Search bar — opens global search modal on click/focus */}
        <button
          onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }))}
          className="hidden md:flex items-center relative cursor-text"
          style={{ width: 200 }}
        >
          <div
            className="w-full pr-9 text-left"
            style={{
              height: 38,
              fontSize: 14,
              padding: '0 36px 0 12px',
              lineHeight: '38px',
              background: 'transparent',
              color: 'var(--gray-500)',
              border: '1px solid var(--border-color)',
              borderRadius: 6,
              boxShadow: '0px 4px 4px 0px rgba(219,219,219,0.25)',
            }}
          >
            Search Keyword
          </div>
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
        </button>
      </div>

      {/* Right: Icon buttons + separator + user avatar */}
      <div className="flex items-center gap-2 min-w-0">
        {/* Fullscreen toggle */}
        <TopbarBtn onClick={toggleFullscreen} title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'} className="hidden md:flex">
          {isFullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
        </TopbarBtn>

        {/* Dark mode toggle — colorful moon/sun */}
        <TopbarBtn onClick={toggleTheme} title={theme === 'dark' ? 'Light mode' : 'Dark mode'}>
          {theme === 'dark' ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="5" fill="#F59E0B" />
              <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" fill="#6366F1" stroke="#6366F1" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </TopbarBtn>

        {/* Apps / Grid — colorful multi-color grid with dropdown */}
        <div className="relative" ref={gridDropdownRef}>
          <TopbarBtn
            onClick={() => setGridOpen(prev => !prev)}
            title="Apps"
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <rect x="1" y="1" width="6.5" height="6.5" rx="1.5" fill="#FF6F61" />
              <rect x="10.5" y="1" width="6.5" height="6.5" rx="1.5" fill="#6366F1" />
              <rect x="1" y="10.5" width="6.5" height="6.5" rx="1.5" fill="#10B981" />
              <rect x="10.5" y="10.5" width="6.5" height="6.5" rx="1.5" fill="#F59E0B" />
            </svg>
          </TopbarBtn>
          {gridOpen && (
            <div
              className="absolute right-0 mt-1 z-50"
              style={{
                width: 280,
                maxWidth: 'calc(100vw - 2rem)',
                background: 'var(--card-bg)',
                border: '1px solid var(--border-color)',
                borderRadius: 8,
                boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
              }}
            >
              {/* Header */}
              <div
                className="flex items-center justify-between px-4 py-3"
                style={{ borderBottom: '1px solid var(--border-color)' }}
              >
                <span className="font-semibold text-sm" style={{ color: 'var(--foreground)' }}>Contacts</span>
                <button
                  onClick={() => {
                    window.dispatchEvent(new Event('toggle-active-members'))
                    setGridOpen(false)
                  }}
                  className="flex items-center justify-center transition-colors"
                  style={{ color: 'var(--gray-500)' }}
                  title="Expand"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="13 17 18 12 13 7" />
                    <polyline points="6 17 11 12 6 7" />
                  </svg>
                </button>
              </div>
              {/* Contacts link — unified contacts page per role */}
              <Link
                href={(() => {
                  const role = user?.role
                  const base = (role === 'admin' || role === 'sub-admin') ? '/admin' : role === 'bdm' ? '/bdm' : role === 'team_leader' ? '/leader' : '/member'
                  return `${base}/contacts`
                })()}
                onClick={() => setGridOpen(false)}
                className="block px-4 py-2.5 text-sm transition-colors"
                style={{ color: 'var(--foreground)' }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--background)'}
                onMouseLeave={e => e.currentTarget.style.background = ''}
              >
                View All the Contacts
              </Link>

              {/* Activities header */}
              <div
                className="flex items-center justify-between px-4 py-3"
                style={{ borderTop: '1px solid var(--border-color)', borderBottom: '1px solid var(--border-color)' }}
              >
                <span className="font-semibold text-sm" style={{ color: 'var(--foreground)' }}>Activities</span>
                <button
                  onClick={() => {
                    const role = user?.role
                    const base = (role === 'admin' || role === 'sub-admin') ? '/admin' : role === 'bdm' ? '/bdm' : role === 'team_leader' ? '/leader' : '/member'
                    window.location.href = `${base}/activities`
                    setGridOpen(false)
                  }}
                  className="flex items-center justify-center transition-colors"
                  style={{ color: 'var(--gray-500)' }}
                  title="Expand"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="13 17 18 12 13 7" />
                    <polyline points="6 17 11 12 6 7" />
                  </svg>
                </button>
              </div>
              {/* Activities link — unified activities page per role */}
              <Link
                href={(() => {
                  const role = user?.role
                  const base = (role === 'admin' || role === 'sub-admin') ? '/admin' : role === 'bdm' ? '/bdm' : role === 'team_leader' ? '/leader' : '/member'
                  return `${base}/activities`
                })()}
                onClick={() => setGridOpen(false)}
                className="block px-4 py-2.5 text-sm transition-colors"
                style={{ color: 'var(--foreground)' }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--background)'}
                onMouseLeave={e => e.currentTarget.style.background = ''}
              >
                Activities
              </Link>
            </div>
          )}
        </div>

        {/* Help — purple hexagon with ? → links to FAQ page */}
        <TopbarBtn
          onClick={() => {
            const role = user?.role
            const base = (role === 'admin' || role === 'sub-admin') ? '/admin' : role === 'bdm' ? '/bdm' : role === 'team_leader' ? '/leader' : '/member'
            window.location.href = `${base}/faq`
          }}
          title="FAQ"
          className="hidden sm:flex"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path d="M12 2l8.66 5v10L12 22l-8.66-5V7L12 2z" fill="#6366F1" />
            <text x="12" y="16" textAnchor="middle" fontSize="12" fontWeight="bold" fill="white">?</text>
          </svg>
        </TopbarBtn>

        {/* Support — life-buoy icon, opens contact-form modal */}
        <SupportButton />

        {/* Notifications — bell with red dot */}
        <NotificationBell />

        {/* Chat shortcut — colorful chat icon with red dot */}
        <TopbarBtn
          onClick={() => {
            const role = user?.role
            const base = (role === 'admin' || role === 'sub-admin') ? '/admin' : role === 'bdm' ? '/bdm' : role === 'team_leader' ? '/leader' : '/member'
            window.location.href = `${base}/chat`
          }}
          title="Chat"
          className="hidden sm:flex relative"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" fill="#F59E0B" stroke="#F59E0B" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="8" cy="10" r="1" fill="white" />
            <circle cx="12" cy="10" r="1" fill="white" />
            <circle cx="16" cy="10" r="1" fill="white" />
          </svg>
          <span
            className="absolute"
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: 'var(--danger)',
              border: '2px solid var(--card-bg)',
              top: 4,
              right: 4,
            }}
          />
        </TopbarBtn>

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

        {/* User avatar + dropdown */}
        <div className="relative" ref={profileDropdownRef}>
          <button
            onClick={() => setProfileOpen(v => !v)}
            className="relative flex items-center gap-2.5 transition-opacity hover:opacity-80 min-w-0 cursor-pointer"
          >
            <div className="relative">
              {user?.profilePicture ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.profilePicture}
                  alt={user?.name}
                  className="object-cover"
                  style={{ width: 38, height: 38, borderRadius: 6, border: '2px solid var(--border-color)' }}
                />
              ) : (
                <div
                  className="flex items-center justify-center text-sm font-semibold text-white"
                  style={{ width: 38, height: 38, borderRadius: 6, background: 'var(--primary)' }}
                >
                  {user?.name?.charAt(0)?.toUpperCase()}
                </div>
              )}
              <span
                className="absolute"
                style={{
                  width: 8, height: 8, borderRadius: '50%',
                  background: 'var(--success)',
                  border: '2px solid var(--card-bg)',
                  bottom: 0, right: 0,
                }}
              />
            </div>
          </button>

          {profileOpen && (
            <div
              className="absolute right-0 top-full mt-2 z-50 dropdown-menu"
              style={{ width: 220 }}
            >
              {/* User info header */}
              <div className="px-4 py-3 border-b border-[var(--card-border)]">
                <p className="text-sm font-semibold text-[var(--foreground)] truncate">{user?.name || '—'}</p>
                <p className="text-xs text-[var(--gray-500)] truncate">{user?.email}</p>
                <span className="mt-1 inline-block rounded-full bg-[var(--primary-light)] px-2 py-0.5 text-[10px] font-semibold text-[var(--primary)]">
                  {roleLabels[user?.role] || user?.role}
                </span>
              </div>
              {/* Links */}
              <div className="py-1">
                <Link
                  href={profileHref}
                  onClick={() => setProfileOpen(false)}
                  className="dropdown-item w-full text-left"
                >
                  <UserCircle size={14} /> My Profile
                </Link>
                <Link
                  href={settingsHref}
                  onClick={() => setProfileOpen(false)}
                  className="dropdown-item w-full text-left"
                >
                  <Settings size={14} /> Settings
                </Link>
              </div>
              <div className="border-t border-[var(--card-border)] py-1">
                <button
                  onClick={handleLogout}
                  className="dropdown-item w-full text-left text-red-600 hover:!bg-red-50 dark:hover:!bg-red-950"
                >
                  <LogOut size={14} /> Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
