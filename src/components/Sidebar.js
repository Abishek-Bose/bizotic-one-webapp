'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Users, UsersRound, Building2, ListTodo, Receipt, LogOut, Menu, X, UserCircle, ClipboardCheck, ScrollText, FileText, Clock, Package, Wallet, CalendarCheck, MessageCircle, Bell, Settings } from 'lucide-react'
import { useState, useEffect } from 'react'

const adminLinks = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/users', label: 'Users', icon: Users },
  { href: '/admin/teams', label: 'Teams', icon: UsersRound },
  { href: '/admin/clients', label: 'Clients', icon: Building2 },
  { href: '/admin/tasks', label: 'Tasks', icon: ListTodo },
  { href: '/admin/billing', label: 'Billing', icon: Receipt },
  { href: '/admin/items', label: 'Items', icon: Package },
  { href: '/admin/expenses', label: 'Expenses', icon: Wallet },
  { href: '/admin/profile-requests', label: 'Profile Requests', icon: ClipboardCheck },
  { href: '/admin/attendance', label: 'Attendance', icon: CalendarCheck },
  { href: '/admin/time-logs', label: 'Time Logs', icon: Clock },
  { href: '/admin/reports', label: 'Reports', icon: FileText },
  { href: '/admin/audit-log', label: 'Audit Log', icon: ScrollText },
  { href: '/admin/notifications', label: 'Notifications', icon: Bell },
  { href: '/admin/chat', label: 'Chat', icon: MessageCircle },
  { href: '/admin/company-settings', label: 'Company Settings', icon: Settings },
  { href: '/admin/profile', label: 'Profile', icon: UserCircle },
]

const bdmLinks = [
  { href: '/bdm/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/bdm/tasks', label: 'Tasks', icon: ListTodo },
  { href: '/bdm/clients', label: 'Clients', icon: Building2 },
  { href: '/bdm/billing', label: 'Billing', icon: Receipt },
  { href: '/bdm/items', label: 'Items', icon: Package },
  { href: '/bdm/expenses', label: 'Expenses', icon: Wallet },
  { href: '/bdm/attendance', label: 'Attendance', icon: CalendarCheck },
  { href: '/bdm/reports', label: 'Reports', icon: FileText },
  { href: '/bdm/notifications', label: 'Notifications', icon: Bell },
  { href: '/bdm/chat', label: 'Chat', icon: MessageCircle },
  { href: '/bdm/profile', label: 'Profile', icon: UserCircle },
]

const leaderLinks = [
  { href: '/leader/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/leader/tasks', label: 'Tasks', icon: ListTodo },
  { href: '/leader/team', label: 'My Team', icon: UsersRound },
  { href: '/leader/billing', label: 'Billing', icon: Receipt },
  { href: '/leader/attendance', label: 'Attendance', icon: CalendarCheck },
  { href: '/leader/reports', label: 'Reports', icon: FileText },
  { href: '/leader/notifications', label: 'Notifications', icon: Bell },
  { href: '/leader/chat', label: 'Chat', icon: MessageCircle },
  { href: '/leader/profile', label: 'Profile', icon: UserCircle },
]

const memberLinks = [
  { href: '/member/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/member/tasks', label: 'Tasks', icon: ListTodo },
  { href: '/member/team', label: 'My Team', icon: UsersRound },
  { href: '/member/billing', label: 'Billing', icon: Receipt },
  { href: '/member/attendance', label: 'Attendance', icon: CalendarCheck },
  { href: '/member/reports', label: 'Reports', icon: FileText },
  { href: '/member/notifications', label: 'Notifications', icon: Bell },
  { href: '/member/chat', label: 'Chat', icon: MessageCircle },
  { href: '/member/profile', label: 'Profile', icon: UserCircle },
]

const linksByRole = {
  admin: adminLinks,
  bdm: bdmLinks,
  team_leader: leaderLinks,
  team_member: memberLinks,
}

export default function Sidebar({ role }) {
  const pathname = usePathname()
  const links = linksByRole[role] || []
  const [open, setOpen] = useState(false)

  // Close sidebar on route change (mobile)
  useEffect(() => {
    setOpen(false)
  }, [pathname])

  async function handleLogout() {
    await fetch('/api/attendance/check-out', { method: 'POST' }).catch(() => {})
    await fetch('/api/auth/logout', { method: 'POST' })
    window.location.href = '/login?logout=1'
  }

  return (
    <>
      {/* Mobile toggle button */}
      <button
        onClick={() => setOpen(true)}
        className="fixed left-4 top-3.5 z-40 rounded-lg bg-white dark:bg-zinc-900 p-1.5 shadow border border-zinc-200 dark:border-zinc-700 md:hidden"
      >
        <Menu size={20} className="text-zinc-700 dark:text-zinc-300" />
      </button>

      {/* Overlay */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/30 md:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`fixed left-0 top-0 z-50 flex h-screen w-56 flex-col border-r border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 transition-transform duration-200 md:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-14 items-center justify-between border-b border-zinc-200 dark:border-zinc-800 px-5">
          <img src="/logo.png" alt="Bizotic" className="h-12 w-auto drop-shadow-[0_2px_4px_rgba(0,0,0,0.3)] dark:invert dark:hue-rotate-180 dark:drop-shadow-[0_2px_4px_rgba(255,255,255,0.3)]" />
          <button onClick={() => setOpen(false)} className="rounded p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 md:hidden">
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 min-h-0 overflow-y-auto space-y-1 px-3 py-4">
          {links.map((link) => {
            const Icon = link.icon
            const active = pathname === link.href || pathname.startsWith(link.href + '/')
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 md:py-2 text-sm font-medium transition-colors min-h-[44px] md:min-h-0 ${
                  active
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                <Icon size={18} />
                {link.label}
              </Link>
            )
          })}
        </nav>

        <div className="flex-shrink-0 border-t border-zinc-200 dark:border-zinc-800 px-3 py-4">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 md:py-2 text-sm font-medium text-zinc-600 dark:text-zinc-400 transition-colors hover:bg-red-50 dark:hover:bg-red-950 hover:text-red-600 min-h-[44px] md:min-h-0"
          >
            <LogOut size={18} />
            Sign out
          </button>
        </div>
      </aside>
    </>
  )
}
