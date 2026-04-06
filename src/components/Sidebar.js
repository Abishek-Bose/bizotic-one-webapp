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

// Grouped navigation per role
const adminSections = [
  {
    label: 'Main',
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
    label: 'Finance',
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
    label: 'System',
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
  {
    label: 'Main',
    links: [
      { href: '/bdm/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    ],
  },
  {
    label: 'CRM',
    links: [
      { href: '/bdm/tasks', label: 'Tasks', icon: ListTodo },
      { href: '/bdm/clients', label: 'Clients', icon: Building2 },
      { href: '/bdm/calendar', label: 'Calendar', icon: Calendar },
    ],
  },
  {
    label: 'Finance',
    links: [
      { href: '/bdm/billing', label: 'Billing', icon: Receipt },
      { href: '/bdm/items', label: 'Items', icon: Package },
      { href: '/bdm/expenses', label: 'Expenses', icon: Wallet },
    ],
  },
  {
    label: 'HR',
    links: [
      { href: '/bdm/attendance', label: 'Attendance', icon: CalendarCheck },
    ],
  },
  {
    label: 'System',
    links: [
      { href: '/bdm/reports', label: 'Reports', icon: FileText },
      { href: '/bdm/notifications', label: 'Notifications', icon: Bell },
      { href: '/bdm/chat', label: 'Chat', icon: MessageCircle },
      { href: '/bdm/profile', label: 'Profile', icon: UserCircle },
    ],
  },
]

const leaderSections = [
  {
    label: 'Main',
    links: [
      { href: '/leader/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    ],
  },
  {
    label: 'CRM',
    links: [
      { href: '/leader/tasks', label: 'Tasks', icon: ListTodo },
      { href: '/leader/calendar', label: 'Calendar', icon: Calendar },
      { href: '/leader/team', label: 'My Team', icon: UsersRound },
    ],
  },
  {
    label: 'Finance',
    links: [
      { href: '/leader/billing', label: 'Billing', icon: Receipt },
    ],
  },
  {
    label: 'HR',
    links: [
      { href: '/leader/attendance', label: 'Attendance', icon: CalendarCheck },
    ],
  },
  {
    label: 'System',
    links: [
      { href: '/leader/reports', label: 'Reports', icon: FileText },
      { href: '/leader/notifications', label: 'Notifications', icon: Bell },
      { href: '/leader/chat', label: 'Chat', icon: MessageCircle },
      { href: '/leader/profile', label: 'Profile', icon: UserCircle },
    ],
  },
]

const memberSections = [
  {
    label: 'Main',
    links: [
      { href: '/member/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    ],
  },
  {
    label: 'CRM',
    links: [
      { href: '/member/tasks', label: 'Tasks', icon: ListTodo },
      { href: '/member/calendar', label: 'Calendar', icon: Calendar },
      { href: '/member/team', label: 'My Team', icon: UsersRound },
    ],
  },
  {
    label: 'Finance',
    links: [
      { href: '/member/billing', label: 'Billing', icon: Receipt },
    ],
  },
  {
    label: 'HR',
    links: [
      { href: '/member/attendance', label: 'Attendance', icon: CalendarCheck },
    ],
  },
  {
    label: 'System',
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

function SidebarSection({ section, collapsed: sidebarCollapsed, pathname }) {
  // Check if any link in this section is active
  const hasActive = section.links.some(l => pathname === l.href || pathname.startsWith(l.href + '/'))
  const [open, setOpen] = useState(true)

  // Single-link sections (like Main) don't need a collapsible header
  const isSingleLink = section.links.length === 1

  if (sidebarCollapsed) {
    return (
      <div className="space-y-0.5">
        {section.links.map(link => {
          const Icon = link.icon
          const active = pathname === link.href || pathname.startsWith(link.href + '/')
          return (
            <Link
              key={link.href}
              href={link.href}
              title={link.label}
              className="flex items-center justify-center rounded-md p-2.5 transition-all"
              style={{
                color: active ? 'var(--primary)' : 'var(--menu-text)',
                background: active ? 'var(--menu-active-bg)' : undefined,
              }}
              onMouseEnter={e => { if (!active) { e.currentTarget.style.background = 'var(--menu-active-bg)'; e.currentTarget.style.color = 'var(--primary)' } }}
              onMouseLeave={e => { if (!active) { e.currentTarget.style.background = ''; e.currentTarget.style.color = 'var(--menu-text)' } }}
            >
              <Icon size={18} />
            </Link>
          )
        })}
      </div>
    )
  }

  return (
    <div>
      {/* Section header */}
      {isSingleLink ? null : (
        <button
          onClick={() => setOpen(v => !v)}
          className="flex w-full items-center justify-between px-3 pt-4 pb-1"
        >
          <span className="section-label" style={{ padding: 0 }}>{section.label}</span>
          <ChevronDown
            size={14}
            style={{
              color: 'var(--gray-500)',
              transform: open ? 'rotate(0deg)' : 'rotate(-90deg)',
              transition: 'transform 0.2s',
            }}
          />
        </button>
      )}

      {/* Links */}
      {(isSingleLink || open) && (
        <div className="space-y-0.5" style={{ marginTop: isSingleLink ? 0 : 4 }}>
          {section.links.map(link => {
            const Icon = link.icon
            const active = pathname === link.href || pathname.startsWith(link.href + '/')
            return (
              <Link
                key={link.href}
                href={link.href}
                className="group flex items-center gap-3 rounded-md px-3 py-2 text-[13px] font-medium transition-all min-h-[44px] md:min-h-0"
                style={{
                  color: active ? 'var(--primary)' : 'var(--menu-text)',
                  background: active ? 'var(--menu-active-bg)' : undefined,
                }}
                onMouseEnter={e => { if (!active) { e.currentTarget.style.background = 'var(--menu-active-bg)'; e.currentTarget.style.color = 'var(--primary)' } }}
                onMouseLeave={e => { if (!active) { e.currentTarget.style.background = ''; e.currentTarget.style.color = 'var(--menu-text)' } }}
              >
                <Icon size={18} style={{ color: active ? 'var(--primary)' : undefined }} className={active ? '' : 'group-hover:text-[var(--primary)]'} />
                {link.label}
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default function Sidebar({ role }) {
  const pathname = usePathname()
  const sections = sectionsByRole[role] || []
  const [mobileOpen, setMobileOpen] = useState(false)
  const { collapsed, toggleCollapsed } = useSidebar()

  // Close mobile sidebar on route change
  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  async function handleLogout() {
    await fetch('/api/attendance/check-out', { method: 'POST' }).catch(() => {})
    await fetch('/api/auth/logout', { method: 'POST' })
    window.location.href = '/login?logout=1'
  }

  const sidebarWidth = collapsed ? 'var(--sidebar-collapsed)' : 'var(--sidebar-width)'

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
        className={`fixed left-0 top-0 z-50 flex h-screen flex-col transition-all duration-200 md:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
        style={{
          width: mobileOpen ? 'var(--sidebar-width)' : sidebarWidth,
          background: 'var(--sidebar-bg)',
          borderRight: '1px solid var(--sidebar-border)',
        }}
      >
        {/* Logo */}
        <div
          className="flex h-14 items-center justify-between px-4 flex-shrink-0"
          style={{ borderBottom: '1px solid var(--sidebar-border)' }}
        >
          {(!collapsed || mobileOpen) ? (
            <img
              src="/logo.png"
              alt="Bizotic"
              className="h-10 w-auto drop-shadow-[0_2px_4px_rgba(0,0,0,0.15)] dark:invert dark:hue-rotate-180"
            />
          ) : (
            <img
              src="/logo.png"
              alt="Bizotic"
              className="h-8 w-8 object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.15)] dark:invert dark:hue-rotate-180 mx-auto"
            />
          )}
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
        <nav className="flex-1 min-h-0 overflow-y-auto px-2 py-2">
          {sections.map((section, idx) => (
            <SidebarSection
              key={section.label + idx}
              section={section}
              collapsed={collapsed && !mobileOpen}
              pathname={pathname}
            />
          ))}
        </nav>

        {/* Footer: Collapse toggle + Logout */}
        <div className="flex-shrink-0" style={{ borderTop: '1px solid var(--sidebar-border)' }}>
          {/* Collapse toggle (desktop only) */}
          <button
            onClick={toggleCollapsed}
            className="hidden md:flex w-full items-center gap-3 px-4 py-2.5 text-[13px] font-medium transition-colors"
            style={{ color: 'var(--menu-text)', borderBottom: '1px solid var(--sidebar-border)' }}
            onMouseEnter={e => { e.currentTarget.style.color = 'var(--primary)'; e.currentTarget.style.background = 'var(--menu-active-bg)' }}
            onMouseLeave={e => { e.currentTarget.style.color = 'var(--menu-text)'; e.currentTarget.style.background = '' }}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <PanelLeft size={18} className="mx-auto" />
            ) : (
              <>
                <PanelLeftClose size={18} />
                <span>Collapse</span>
              </>
            )}
          </button>

          {/* Logout */}
          <button
            onClick={handleLogout}
            className={`flex w-full items-center gap-3 px-4 py-3 text-[13px] font-medium transition-colors min-h-[44px] md:min-h-0 ${collapsed && !mobileOpen ? 'justify-center' : ''}`}
            style={{ color: 'var(--menu-text)' }}
            onMouseEnter={e => { e.currentTarget.style.color = 'var(--danger)'; e.currentTarget.style.background = 'var(--danger-light)' }}
            onMouseLeave={e => { e.currentTarget.style.color = 'var(--menu-text)'; e.currentTarget.style.background = '' }}
            title="Sign out"
          >
            <LogOut size={18} />
            {(!collapsed || mobileOpen) && <span>Sign out</span>}
          </button>
        </div>
      </aside>
    </>
  )
}
