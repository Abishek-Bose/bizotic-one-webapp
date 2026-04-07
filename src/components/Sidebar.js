'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, Users, UsersRound, Building2, ListTodo, Receipt,
  LogOut, Menu, X, UserCircle, ClipboardCheck, ScrollText, FileText,
  Clock, Package, Wallet, CalendarCheck, MessageCircle, Bell, Settings,
  ChevronDown, PanelLeftClose, PanelLeft, Calendar,
} from 'lucide-react'
import { useState, useEffect } from 'react'
import { useSidebar } from './SidebarContext'

// ── Navigation definitions per role ──

const adminSections = [
  {
    label: 'MAIN MENU',
    links: [
      { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    ],
  },
  {
    label: 'CRM',
    links: [
      { href: '/admin/clients', label: 'Clients', icon: Building2 },
      { href: '/admin/tasks', label: 'Tasks', icon: ListTodo },
      { href: '/admin/calendar', label: 'Calendar', icon: Calendar },
      { href: '/admin/users', label: 'Users', icon: Users },
      { href: '/admin/teams', label: 'Teams', icon: UsersRound },
    ],
  },
  {
    label: 'FINANCE',
    links: [
      { href: '/admin/billing', label: 'Billing', icon: Receipt },
      { href: '/admin/items', label: 'Items', icon: Package },
      { href: '/admin/expenses', label: 'Expenses', icon: Wallet },
    ],
  },
  {
    label: 'HR',
    links: [
      { href: '/admin/attendance', label: 'Attendance', icon: CalendarCheck },
      { href: '/admin/time-logs', label: 'Time Logs', icon: Clock },
      { href: '/admin/profile-requests', label: 'Profile Requests', icon: ClipboardCheck },
    ],
  },
  {
    label: 'SYSTEM',
    links: [
      { href: '/admin/reports', label: 'Reports', icon: FileText },
      { href: '/admin/audit-log', label: 'Audit Log', icon: ScrollText },
      { href: '/admin/notifications', label: 'Notifications', icon: Bell },
      { href: '/admin/chat', label: 'Chat', icon: MessageCircle },
      { href: '/admin/company-settings', label: 'Company Settings', icon: Settings },
      { href: '/admin/profile', label: 'Profile', icon: UserCircle },
    ],
  },
]

const bdmSections = [
  { label: 'MAIN MENU', links: [{ href: '/bdm/dashboard', label: 'Dashboard', icon: LayoutDashboard }] },
  {
    label: 'CRM',
    links: [
      { href: '/bdm/tasks', label: 'Tasks', icon: ListTodo },
      { href: '/bdm/clients', label: 'Clients', icon: Building2 },
      { href: '/bdm/calendar', label: 'Calendar', icon: Calendar },
    ],
  },
  {
    label: 'FINANCE',
    links: [
      { href: '/bdm/billing', label: 'Billing', icon: Receipt },
      { href: '/bdm/items', label: 'Items', icon: Package },
      { href: '/bdm/expenses', label: 'Expenses', icon: Wallet },
    ],
  },
  { label: 'HR', links: [{ href: '/bdm/attendance', label: 'Attendance', icon: CalendarCheck }] },
  {
    label: 'SYSTEM',
    links: [
      { href: '/bdm/reports', label: 'Reports', icon: FileText },
      { href: '/bdm/notifications', label: 'Notifications', icon: Bell },
      { href: '/bdm/chat', label: 'Chat', icon: MessageCircle },
      { href: '/bdm/profile', label: 'Profile', icon: UserCircle },
    ],
  },
]

const leaderSections = [
  { label: 'MAIN MENU', links: [{ href: '/leader/dashboard', label: 'Dashboard', icon: LayoutDashboard }] },
  {
    label: 'CRM',
    links: [
      { href: '/leader/tasks', label: 'Tasks', icon: ListTodo },
      { href: '/leader/calendar', label: 'Calendar', icon: Calendar },
      { href: '/leader/team', label: 'My Team', icon: UsersRound },
    ],
  },
  { label: 'FINANCE', links: [{ href: '/leader/billing', label: 'Billing', icon: Receipt }] },
  { label: 'HR', links: [{ href: '/leader/attendance', label: 'Attendance', icon: CalendarCheck }] },
  {
    label: 'SYSTEM',
    links: [
      { href: '/leader/reports', label: 'Reports', icon: FileText },
      { href: '/leader/notifications', label: 'Notifications', icon: Bell },
      { href: '/leader/chat', label: 'Chat', icon: MessageCircle },
      { href: '/leader/profile', label: 'Profile', icon: UserCircle },
    ],
  },
]

const memberSections = [
  { label: 'MAIN MENU', links: [{ href: '/member/dashboard', label: 'Dashboard', icon: LayoutDashboard }] },
  {
    label: 'CRM',
    links: [
      { href: '/member/tasks', label: 'Tasks', icon: ListTodo },
      { href: '/member/calendar', label: 'Calendar', icon: Calendar },
      { href: '/member/team', label: 'My Team', icon: UsersRound },
    ],
  },
  { label: 'FINANCE', links: [{ href: '/member/billing', label: 'Billing', icon: Receipt }] },
  { label: 'HR', links: [{ href: '/member/attendance', label: 'Attendance', icon: CalendarCheck }] },
  {
    label: 'SYSTEM',
    links: [
      { href: '/member/reports', label: 'Reports', icon: FileText },
      { href: '/member/notifications', label: 'Notifications', icon: Bell },
      { href: '/member/chat', label: 'Chat', icon: MessageCircle },
      { href: '/member/profile', label: 'Profile', icon: UserCircle },
    ],
  },
]

const sectionsByRole = {
  admin: adminSections,
  bdm: bdmSections,
  team_leader: leaderSections,
  team_member: memberSections,
}

// ── Icon box component (28x28 with background) ──

function IconBox({ icon: Icon, active }) {
  return (
    <span
      className="flex items-center justify-center flex-shrink-0"
      style={{
        width: 28,
        height: 28,
        borderRadius: 5,
        background: active ? 'var(--primary)' : 'var(--background)',
        color: active ? '#fff' : 'var(--gray-500)',
        transition: 'all 0.2s ease',
      }}
    >
      <Icon size={16} />
    </span>
  )
}

// ── Sidebar Section ──

function SidebarSection({ section, isCollapsed, pathname }) {
  const [open, setOpen] = useState(true)

  // Collapsed mode — icon only
  if (isCollapsed) {
    return (
      <div style={{ marginBottom: 6 }}>
        {section.links.map(link => {
          const active = pathname === link.href || pathname.startsWith(link.href + '/')
          return (
            <Link
              key={link.href}
              href={link.href}
              title={link.label}
              className="flex items-center justify-center transition-all"
              style={{
                padding: '8px 0',
                borderRadius: 6,
                background: active ? 'var(--menu-active-bg)' : undefined,
              }}
              onMouseEnter={e => { if (!active) e.currentTarget.style.background = 'var(--menu-active-bg)' }}
              onMouseLeave={e => { if (!active) e.currentTarget.style.background = '' }}
            >
              <IconBox icon={link.icon} active={active} />
            </Link>
          )
        })}
      </div>
    )
  }

  return (
    <div style={{ marginBottom: 4 }}>
      {/* Section heading — matching reference: 13px, 500 weight, uppercase, gray */}
      <div
        className="flex items-center justify-between cursor-pointer select-none"
        onClick={() => setOpen(v => !v)}
        style={{ padding: '8px 15px 12px', margin: '8px 0 0' }}
      >
        <span
          style={{
            fontSize: 13,
            fontWeight: 500,
            textTransform: 'uppercase',
            color: 'var(--menu-text)',
            letterSpacing: '0.02em',
          }}
        >
          {section.label}
        </span>
      </div>

      {/* Links */}
      {open && (
        <div>
          {section.links.map(link => {
            const active = pathname === link.href || pathname.startsWith(link.href + '/')
            return (
              <Link
                key={link.href}
                href={link.href}
                className="flex items-center gap-3 transition-all"
                style={{
                  padding: '10px 15px',
                  marginBottom: 2,
                  borderRadius: 6,
                  fontSize: 15,
                  fontWeight: 500,
                  color: active ? 'var(--primary)' : 'var(--gray-900)',
                  background: active ? 'var(--menu-active-bg)' : undefined,
                }}
                onMouseEnter={e => {
                  if (!active) {
                    e.currentTarget.style.background = 'var(--menu-active-bg)'
                    e.currentTarget.style.color = 'var(--primary)'
                    // Update icon box
                    const box = e.currentTarget.querySelector('[data-icon-box]')
                    if (box) { box.style.background = 'var(--primary)'; box.style.color = '#fff' }
                  }
                }}
                onMouseLeave={e => {
                  if (!active) {
                    e.currentTarget.style.background = ''
                    e.currentTarget.style.color = 'var(--gray-900)'
                    const box = e.currentTarget.querySelector('[data-icon-box]')
                    if (box) { box.style.background = 'var(--background)'; box.style.color = 'var(--gray-500)' }
                  }
                }}
              >
                <span
                  data-icon-box=""
                  className="flex items-center justify-center flex-shrink-0"
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 5,
                    background: active ? 'var(--primary)' : 'var(--background)',
                    color: active ? '#fff' : 'var(--gray-500)',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <link.icon size={16} />
                </span>
                {link.label}
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ── Main Sidebar ──

export default function Sidebar({ role }) {
  const pathname = usePathname()
  const sections = sectionsByRole[role] || []
  const [mobileOpen, setMobileOpen] = useState(false)
  const { collapsed, toggleCollapsed } = useSidebar()

  useEffect(() => { setMobileOpen(false) }, [pathname])

  async function handleLogout() {
    await fetch('/api/attendance/check-out', { method: 'POST' }).catch(() => {})
    await fetch('/api/auth/logout', { method: 'POST' })
    window.location.href = '/login?logout=1'
  }

  const isCollapsed = collapsed && !mobileOpen

  return (
    <>
      {/* Mobile toggle */}
      <button
        onClick={() => setMobileOpen(true)}
        className="fixed left-4 top-3.5 z-40 rounded-md p-1.5 shadow-sm md:hidden"
        style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)' }}
      >
        <Menu size={20} style={{ color: 'var(--menu-text)' }} />
      </button>

      {/* Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-black/30 md:hidden" onClick={() => setMobileOpen(false)} />
      )}

      {/* Sidebar */}
      <aside
        data-sidebar
        className={`fixed left-0 top-0 z-50 flex h-screen flex-col transition-all duration-200 md:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
        style={{
          width: isCollapsed ? 'var(--sidebar-collapsed)' : 'var(--sidebar-width)',
          background: '#ffffff',
          borderRight: '1px solid var(--sidebar-border)',
        }}
      >
        {/* Logo + Collapse toggle */}
        <div
          className="flex items-center justify-between flex-shrink-0 relative"
          style={{
            minHeight: 'var(--topbar-height)',
            padding: isCollapsed ? '0 10px' : '0 15px',
            borderBottom: '1px solid var(--sidebar-border)',
          }}
        >
          {!isCollapsed ? (
            <img
              src="/logo.png"
              alt="Bizotic"
              className="h-10 w-auto drop-shadow-[0_2px_4px_rgba(0,0,0,0.15)] dark:invert dark:hue-rotate-180"
            />
          ) : (
            <img
              src="/logo.png"
              alt="Bizotic"
              className="h-7 w-7 object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.15)] dark:invert dark:hue-rotate-180 mx-auto"
            />
          )}

          {/* Collapse button — circular 22px, matching reference #toggle_btn */}
          <button
            onClick={mobileOpen ? () => setMobileOpen(false) : toggleCollapsed}
            className="hidden md:flex items-center justify-center transition-colors"
            style={{
              width: 22,
              height: 22,
              borderRadius: '50%',
              border: '1px solid var(--sidebar-border)',
              background: 'var(--card-bg)',
              color: 'var(--gray-500)',
              position: 'absolute',
              right: -11,
              top: '50%',
              transform: 'translateY(-50%)',
              zIndex: 60,
              boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'var(--primary)'; e.currentTarget.style.color = '#fff'; e.currentTarget.style.borderColor = 'var(--primary)' }}
            onMouseLeave={e => { e.currentTarget.style.background = 'var(--card-bg)'; e.currentTarget.style.color = 'var(--gray-500)'; e.currentTarget.style.borderColor = 'var(--sidebar-border)' }}
            title={collapsed ? 'Expand' : 'Collapse'}
          >
            {collapsed ? <PanelLeft size={12} /> : <PanelLeftClose size={12} />}
          </button>

          {/* Mobile close */}
          <button
            onClick={() => setMobileOpen(false)}
            className="rounded p-1 md:hidden"
            style={{ color: 'var(--menu-text)' }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 min-h-0 overflow-y-auto" style={{ padding: isCollapsed ? '8px 6px' : '0 8px 8px' }}>
          {sections.map((section, idx) => (
            <SidebarSection
              key={section.label + idx}
              section={section}
              isCollapsed={isCollapsed}
              pathname={pathname}
            />
          ))}
        </nav>

        {/* Logout */}
        <div className="flex-shrink-0" style={{ borderTop: '1px solid var(--sidebar-border)' }}>
          <button
            onClick={handleLogout}
            className={`flex w-full items-center gap-3 transition-colors ${isCollapsed ? 'justify-center' : ''}`}
            style={{
              padding: isCollapsed ? '12px 0' : '12px 15px',
              fontSize: 15,
              fontWeight: 500,
              color: 'var(--menu-text)',
            }}
            onMouseEnter={e => { e.currentTarget.style.color = 'var(--danger)'; e.currentTarget.style.background = 'var(--danger-light)' }}
            onMouseLeave={e => { e.currentTarget.style.color = 'var(--menu-text)'; e.currentTarget.style.background = '' }}
            title="Sign out"
          >
            <span
              className="flex items-center justify-center flex-shrink-0"
              style={{ width: 28, height: 28, borderRadius: 5, background: 'var(--background)', color: 'var(--gray-500)' }}
            >
              <LogOut size={16} />
            </span>
            {!isCollapsed && <span>Sign out</span>}
          </button>
        </div>
      </aside>
    </>
  )
}
