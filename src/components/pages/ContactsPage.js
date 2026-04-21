'use client'

import { useState, useEffect } from 'react'
import { Users, Search, MessageSquare } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import PageHeader from '@/components/PageHeader'
import { SkeletonCard } from '@/components/Skeleton'

const ROLE_LABELS = { admin: 'Admin', 'sub-admin': 'Sub-Admin', bdm: 'BDM', team_leader: 'Team Leader', team_member: 'Team Member' }

function formatLastSeen(iso, isOnline) {
  if (isOnline) return 'Online'
  if (!iso) return 'Offline'
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  if (diff < 1) return 'Just now'
  if (diff < 60) return `${diff} min ago`
  const hr = Math.floor(diff / 60)
  if (hr < 24) return `${hr} hr ago`
  const d = Math.floor(hr / 24)
  if (d < 7) return `${d} day${d > 1 ? 's' : ''} ago`
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
}

export default function ContactsPage() {
  const pathname = usePathname()
  const roleBase = pathname?.startsWith('/admin') ? '/admin'
    : pathname?.startsWith('/bdm') ? '/bdm'
    : pathname?.startsWith('/leader') ? '/leader'
    : '/member'

  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => {
    fetch('/api/users/online')
      .then(r => r.json())
      .then(d => setUsers(d.users || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const filtered = users.filter(u =>
    !search || u.name?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-4">
      <PageHeader breadcrumb={['Home', 'Contacts']} title="Contacts" count={users.length} />

      {/* Search */}
      <div className="relative max-w-md">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--gray-500)]" />
        <input
          type="text"
          placeholder="Search contacts..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] pl-10 pr-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)]"
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Users size={48} className="text-[var(--gray-300)] mb-3" />
          <p className="text-sm text-[var(--gray-500)]">No contacts found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map(u => (
            <div key={u.id} className="card card-body">
              <div className="flex items-center gap-3">
                {u.profilePicture ? (
                  <img src={u.profilePicture} alt={u.name} className="rounded-full object-cover shrink-0" style={{ width: 48, height: 48 }} />
                ) : (
                  <div className="flex items-center justify-center rounded-full text-sm font-bold shrink-0" style={{ width: 48, height: 48, background: 'var(--background)', color: 'var(--gray-500)' }}>
                    {u.name?.charAt(0)?.toUpperCase() || '?'}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold truncate" style={{ color: 'var(--foreground)' }}>{u.name}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="rounded-full" style={{ width: 6, height: 6, background: u.isOnline ? 'var(--success)' : 'var(--gray-300)' }} />
                    <span className="text-xs" style={{ color: 'var(--gray-500)' }}>
                      {formatLastSeen(u.lastSeen, u.isOnline)}
                    </span>
                  </div>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'var(--background)', color: 'var(--gray-500)' }}>
                  {ROLE_LABELS[u.role] || u.role}
                </span>
                <Link
                  href={`${roleBase}/chat?with=${u.id}`}
                  className="inline-flex items-center gap-1 text-xs font-medium transition-colors"
                  style={{ color: 'var(--primary)' }}
                >
                  <MessageSquare size={12} /> Message
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
