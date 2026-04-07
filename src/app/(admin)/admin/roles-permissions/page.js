'use client'

import { useState, useEffect } from 'react'
import { Search, MoreVertical } from 'lucide-react'
import { SkeletonTable } from '@/components/Skeleton'
import ExportButton from '@/components/ExportButton'

const SYSTEM_ROLES = [
  { key: 'admin', label: 'Admin' },
  { key: 'bdm', label: 'BDM' },
  { key: 'team_leader', label: 'Team Leader' },
  { key: 'team_member', label: 'Team Member' },
]

const EXPORT_COLUMNS = [
  { label: 'Role Name', accessor: r => r.label },
  { label: 'Created', accessor: r => r.created || '—' },
]

export default function AdminRolesPermissionsPage() {
  const [loading, setLoading] = useState(true)
  const [roles, setRoles] = useState([])
  const [search, setSearch] = useState('')

  useEffect(() => {
    async function fetchRoleDates() {
      try {
        const res = await fetch('/api/users?limit=1000')
        const data = await res.json()
        const users = data.users || []

        const roleDates = {}
        for (const u of users) {
          const role = u.role
          const created = new Date(u.createdAt)
          if (!roleDates[role] || created < roleDates[role]) {
            roleDates[role] = created
          }
        }

        setRoles(
          SYSTEM_ROLES.map(r => ({
            ...r,
            created: roleDates[r.key]
              ? roleDates[r.key].toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
              : '—',
          }))
        )
      } catch {
        setRoles(SYSTEM_ROLES.map(r => ({ ...r, created: '—' })))
      }
      setLoading(false)
    }
    fetchRoleDates()
  }, [])

  const filtered = roles.filter(r =>
    r.label.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="p-6">
      {/* Page header */}
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-bold" style={{ color: 'var(--foreground)' }}>Roles & Permissions</h1>
          <span
            className="text-xs font-semibold px-1.5 py-0.5 rounded"
            style={{ background: 'var(--success)', color: '#fff', minWidth: 24, textAlign: 'center' }}
          >
            {filtered.length}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <ExportButton columns={EXPORT_COLUMNS} rows={filtered} filename="roles-permissions" title="Roles Export" />
        </div>
      </div>
      {/* Breadcrumb */}
      <p className="text-xs mb-5" style={{ color: 'var(--gray-500)' }}>
        Home &nbsp;&rsaquo;&nbsp; Roles & Permissions
      </p>

      {/* Search + Add */}
      <div className="card p-4 mb-0">
        <div className="flex items-center justify-between mb-4">
          <div className="relative" style={{ width: 200 }}>
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--gray-400)' }} />
            <input
              type="text"
              placeholder="Search"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full"
              style={{
                height: 36,
                fontSize: 13,
                padding: '0 12px 0 32px',
                background: 'transparent',
                color: 'var(--foreground)',
                border: '1px solid var(--border-color)',
                borderRadius: 6,
                outline: 'none',
              }}
            />
          </div>
          <button
            className="btn btn-primary btn-sm"
            disabled
            title="System roles only"
            style={{ opacity: 0.5, cursor: 'not-allowed' }}
          >
            Add New Role
          </button>
        </div>

        {/* Table */}
        {loading ? (
          <SkeletonTable rows={4} cols={4} />
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 text-sm" style={{ color: 'var(--gray-500)' }}>
            No roles found.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="w-full" style={{ minWidth: 600 }}>
              <thead>
                <tr className="table-header">
                  <th style={{ width: 40, padding: '12px 8px' }}>
                    <input type="checkbox" style={{ accentColor: 'var(--primary)' }} />
                  </th>
                  <th className="text-left text-xs font-semibold" style={{ padding: '12px 16px', color: 'var(--foreground)' }}>Role Name</th>
                  <th className="text-left text-xs font-semibold" style={{ padding: '12px 16px', color: 'var(--foreground)' }}>Created</th>
                  <th className="text-center text-xs font-semibold" style={{ padding: '12px 16px', color: 'var(--foreground)', width: 60 }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(role => (
                  <tr key={role.key} className="table-row">
                    <td style={{ padding: '12px 8px' }}>
                      <input type="checkbox" style={{ accentColor: 'var(--primary)' }} />
                    </td>
                    <td className="text-sm font-medium" style={{ padding: '12px 16px', color: 'var(--primary)' }}>
                      {role.label}
                    </td>
                    <td className="text-sm" style={{ padding: '12px 16px', color: 'var(--gray-500)', whiteSpace: 'nowrap' }}>
                      {role.created}
                    </td>
                    <td className="text-center" style={{ padding: '12px 16px' }}>
                      <button
                        className="p-1 rounded transition-colors"
                        style={{ color: 'var(--gray-500)' }}
                      >
                        <MoreVertical size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
