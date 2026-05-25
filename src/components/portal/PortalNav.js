'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Bell } from 'lucide-react'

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

  useEffect(() => {
    fetch('/api/portal/notifications?unreadCount=1')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d) setUnread(d.unread || 0) })
      .catch(() => {})
  }, [pathname])

  async function logout() {
    await fetch('/api/portal/auth/logout', { method: 'POST' }).catch(() => {})
    router.replace('/portal/login')
  }

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-6">
          <span className="font-bold tracking-tight text-slate-900">Client Portal</span>
          <nav className="flex gap-1">
            {LINKS.map((l) => {
              const active = pathname === l.href
              return (
                <Link key={l.href} href={l.href}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium ${active ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:text-slate-900'}`}>
                  {l.label}
                </Link>
              )
            })}
          </nav>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <Link href="/portal/notifications" className="relative rounded-md p-1.5 text-slate-600 hover:text-slate-900" aria-label="Notifications">
            <Bell size={18} />
            {unread > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </Link>
          {clientName && <span className="text-slate-500">{clientName}</span>}
          <button onClick={logout} className="font-medium text-slate-600 hover:text-slate-900">Sign out</button>
        </div>
      </div>
    </header>
  )
}
