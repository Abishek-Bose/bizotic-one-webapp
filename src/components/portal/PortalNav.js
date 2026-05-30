'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Bell, Menu, X } from 'lucide-react'

const LINKS = [
  { href: '/portal', label: 'Status' },
  { href: '/portal/deadlines', label: 'Deadlines' },
  { href: '/portal/invoices', label: 'Invoices' },
  { href: '/portal/documents', label: 'Documents' },
  { href: '/portal/requests', label: 'Requests' },
  { href: '/portal/settings', label: 'Settings' },
]

export default function PortalNav({ clientName }) {
  const pathname = usePathname()
  const router = useRouter()
  const [unread, setUnread] = useState(0)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    fetch('/api/portal/notifications?unreadCount=1')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d) setUnread(d.unread || 0) })
      .catch(() => {})
  }, [pathname])

  // Close the mobile menu when the user navigates.
  useEffect(() => { setOpen(false) }, [pathname])

  async function logout() {
    await fetch('/api/portal/auth/logout', { method: 'POST' }).catch(() => {})
    router.replace('/portal/login')
  }

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <div className="flex min-w-0 items-center gap-3 md:gap-6">
          {/* Mobile hamburger — only renders below the md breakpoint. */}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            className="flex h-9 w-9 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 md:hidden"
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
          <span className="truncate font-bold tracking-tight text-slate-900">Client Portal</span>
          {/* Inline nav for tablet/desktop. */}
          <nav className="hidden gap-1 md:flex">
            {LINKS.map((l) => {
              const active = pathname === l.href
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                    active ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {l.label}
                </Link>
              )
            })}
          </nav>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <Link
            href="/portal/notifications"
            className="relative rounded-md p-1.5 text-slate-600 hover:text-slate-900"
            aria-label="Notifications"
          >
            <Bell size={18} />
            {unread > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </Link>
          {clientName && <span className="hidden text-slate-500 sm:inline">{clientName}</span>}
          <button onClick={logout} className="font-medium text-slate-600 hover:text-slate-900">
            Sign out
          </button>
        </div>
      </div>

      {/* Mobile drawer — slides into view under md. Tap-anywhere-link auto-
          closes via the pathname effect above. */}
      {open && (
        <nav className="border-t border-slate-200 bg-white md:hidden">
          <ul className="mx-auto max-w-5xl divide-y divide-slate-100 px-2 py-1">
            {LINKS.map((l) => {
              const active = pathname === l.href
              return (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className={`block rounded-md px-3 py-2.5 text-sm font-medium ${
                      active ? 'bg-indigo-50 text-indigo-700' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {l.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
      )}
    </header>
  )
}
