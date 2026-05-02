'use client'

import { useState, useEffect, useCallback } from 'react'
import { Search, Plus, X, Trash2, Pencil, Shield, Users, Save, Lock } from 'lucide-react'
import { SkeletonTable } from '@/components/Skeleton'
import ExportButton from '@/components/ExportButton'
import { useToast } from '@/components/Toast'

const EXPORT_COLUMNS = [
  { label: 'Role',         accessor: r => r.label },
  { label: 'Key',          accessor: r => r.key },
  { label: 'System',       accessor: r => r.isSystem ? 'Yes' : 'No' },
  { label: 'Permissions',  accessor: r => r._count?.permissions ?? 0 },
  { label: 'Users',        accessor: r => r._count?.users ?? 0 },
  { label: 'Created',      accessor: r => new Date(r.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) },
]

export default function AdminRolesPermissionsPage() {
  const [loading, setLoading] = useState(true)
  const [roles, setRoles] = useState([])
  const [grouped, setGrouped] = useState({})
  const [search, setSearch] = useState('')
  const [selectedRoleId, setSelectedRoleId] = useState(null)
  const [selectedRole, setSelectedRole] = useState(null) // full detail with permissions
  const [selectedPerms, setSelectedPerms] = useState(new Set())
  const [savingMatrix, setSavingMatrix] = useState(false)
  const [showAddModal, setShowAddModal] = useState(false)
  const toast = useToast()

  const loadList = useCallback(async () => {
    setLoading(true)
    try {
      const [rolesRes, permsRes] = await Promise.all([
        fetch('/api/roles'),
        fetch('/api/permissions'),
      ])
      const rolesData = await rolesRes.json()
      const permsData = await permsRes.json()
      const list = rolesData.roles || []
      setRoles(list)
      setGrouped(permsData.grouped || {})
      if (!selectedRoleId && list.length > 0) setSelectedRoleId(list[0].id)
    } catch {
      toast.error('Failed to load roles')
    }
    setLoading(false)
  }, [selectedRoleId, toast])

  useEffect(() => { loadList() }, [loadList])

  const loadRoleDetail = useCallback(async (id) => {
    if (!id) return
    try {
      const res = await fetch(`/api/roles/${id}`)
      const data = await res.json()
      setSelectedRole(data.role)
      setSelectedPerms(new Set((data.role?.permissions || []).map(rp => rp.permissionId)))
    } catch {
      toast.error('Failed to load role detail')
    }
  }, [toast])

  useEffect(() => { loadRoleDetail(selectedRoleId) }, [selectedRoleId, loadRoleDetail])

  const filtered = roles.filter(r => r.label.toLowerCase().includes(search.toLowerCase()))

  function togglePerm(pid) {
    setSelectedPerms(s => {
      const next = new Set(s)
      if (next.has(pid)) next.delete(pid)
      else next.add(pid)
      return next
    })
  }

  function toggleModule(module, on) {
    const ids = (grouped[module] || []).map(p => p.id)
    setSelectedPerms(s => {
      const next = new Set(s)
      if (on) ids.forEach(i => next.add(i))
      else ids.forEach(i => next.delete(i))
      return next
    })
  }

  async function saveMatrix() {
    if (!selectedRole) return
    setSavingMatrix(true)
    try {
      const res = await fetch(`/api/roles/${selectedRole.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ permissionIds: Array.from(selectedPerms) }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Failed to save')
      } else {
        toast.success('Permissions updated')
        await loadList()
        // Tell every open client (this admin's tabs included) to re-fetch
        // /api/auth/me so the sidebar / page guards re-evaluate immediately.
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('permissions-updated'))
        }
      }
    } catch {
      toast.error('Network error')
    }
    setSavingMatrix(false)
  }

  async function deleteRole(role) {
    if (role.isSystem) { toast.error('System roles cannot be deleted'); return }
    if (role._count.users > 0) { toast.error(`${role._count.users} user(s) still on this role`); return }
    if (!confirm(`Delete role "${role.label}"?`)) return
    const res = await fetch(`/api/roles/${role.id}`, { method: 'DELETE' })
    const data = await res.json()
    if (!res.ok) { toast.error(data.error || 'Failed to delete'); return }
    toast.success('Role deleted')
    if (selectedRoleId === role.id) setSelectedRoleId(null)
    loadList()
  }

  const enabledCount = selectedPerms.size
  const totalPermCount = Object.values(grouped).reduce((sum, arr) => sum + arr.length, 0)

  return (
    <div className="p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-bold" style={{ color: 'var(--foreground)' }}>Roles & Permissions</h1>
          <span className="text-xs font-semibold px-1.5 py-0.5 rounded" style={{ background: 'var(--success)', color: '#fff', minWidth: 24, textAlign: 'center' }}>
            {filtered.length}
          </span>
        </div>
        <ExportButton columns={EXPORT_COLUMNS} rows={filtered} filename="roles-permissions" title="Roles Export" />
      </div>
      <p className="text-xs" style={{ color: 'var(--gray-500)' }}>Home › Roles & Permissions</p>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Roles List */}
        <div className="card p-4 lg:col-span-4">
          <div className="flex items-center justify-between mb-4 gap-2">
            <div className="relative flex-1">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--gray-400)' }} />
              <input
                type="text"
                placeholder="Search roles"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full"
                style={{ height: 36, fontSize: 13, padding: '0 12px 0 32px', background: 'transparent', color: 'var(--foreground)', border: '1px solid var(--border-color)', borderRadius: 6, outline: 'none' }}
              />
            </div>
            <button onClick={() => setShowAddModal(true)} className="btn btn-primary btn-sm shrink-0">
              <Plus size={16} /> New
            </button>
          </div>

          {loading ? (
            <SkeletonTable rows={4} cols={2} />
          ) : filtered.length === 0 ? (
            <div className="text-center py-10 text-sm" style={{ color: 'var(--gray-500)' }}>No roles found.</div>
          ) : (
            <ul className="space-y-1">
              {filtered.map(r => {
                const active = r.id === selectedRoleId
                return (
                  <li key={r.id}>
                    <button
                      onClick={() => setSelectedRoleId(r.id)}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left transition-colors"
                      style={{ background: active ? 'var(--primary-light)' : 'transparent', border: `1px solid ${active ? 'var(--primary)' : 'transparent'}` }}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {r.isSystem ? <Lock size={13} style={{ color: 'var(--gray-500)' }} /> : <Shield size={13} style={{ color: 'var(--primary)' }} />}
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate" style={{ color: active ? 'var(--primary)' : 'var(--foreground)' }}>{r.label}</p>
                          <p className="text-xs" style={{ color: 'var(--gray-500)' }}>
                            {r._count.permissions} perms · {r._count.users} users
                          </p>
                        </div>
                      </div>
                      {!r.isSystem && (
                        <button
                          onClick={(e) => { e.stopPropagation(); deleteRole(r) }}
                          className="p-1 rounded hover:bg-[var(--danger-light)]"
                          title="Delete role"
                        >
                          <Trash2 size={15} style={{ color: 'var(--danger)' }} />
                        </button>
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {/* Permission Matrix */}
        <div className="card p-5 lg:col-span-8">
          {!selectedRole ? (
            <div className="text-center py-12 text-sm" style={{ color: 'var(--gray-500)' }}>Select a role to view its permissions.</div>
          ) : (
            <>
              <div className="flex items-start justify-between gap-3 mb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold" style={{ color: 'var(--foreground)' }}>{selectedRole.label}</h2>
                    {selectedRole.isSystem && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded uppercase" style={{ background: 'var(--gray-100)', color: 'var(--gray-700)' }}>System</span>
                    )}
                  </div>
                  {selectedRole.description && (
                    <p className="text-xs mt-0.5" style={{ color: 'var(--gray-500)' }}>{selectedRole.description}</p>
                  )}
                  <p className="text-xs mt-1" style={{ color: 'var(--gray-500)' }}>
                    <Users size={11} className="inline mr-1" />{selectedRole._count.users} user(s) · {enabledCount}/{totalPermCount} permissions enabled
                  </p>
                </div>
                <button onClick={saveMatrix} disabled={savingMatrix} className="btn btn-primary btn-sm">
                  <Save size={14} /> {savingMatrix ? 'Saving...' : 'Save Changes'}
                </button>
              </div>

              <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
                {Object.entries(grouped).map(([module, perms]) => {
                  const moduleEnabledCount = perms.filter(p => selectedPerms.has(p.id)).length
                  const allOn = moduleEnabledCount === perms.length
                  const someOn = moduleEnabledCount > 0 && !allOn
                  return (
                    <div key={module} className="rounded-lg border border-[var(--card-border)]">
                      <div className="flex items-center justify-between px-4 py-2.5 border-b border-[var(--card-border)]" style={{ background: 'var(--background)' }}>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>{module}</span>
                          <span className="text-xs" style={{ color: 'var(--gray-500)' }}>{moduleEnabledCount}/{perms.length}</span>
                        </div>
                        <label className="flex items-center gap-1.5 text-xs cursor-pointer" style={{ color: 'var(--gray-500)' }}>
                          <input
                            type="checkbox"
                            checked={allOn}
                            ref={el => { if (el) el.indeterminate = someOn }}
                            onChange={e => toggleModule(module, e.target.checked)}
                            style={{ accentColor: 'var(--primary)' }}
                          />
                          Toggle all
                        </label>
                      </div>
                      <div className="divide-y divide-[var(--card-border)]">
                        {perms.map(p => (
                          <label key={p.id} className="flex items-center justify-between px-4 py-2.5 cursor-pointer hover:bg-[var(--background)]">
                            <div className="min-w-0">
                              <p className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>{p.label}</p>
                              <p className="text-xs font-mono" style={{ color: 'var(--gray-500)' }}>{p.key}</p>
                            </div>
                            <input
                              type="checkbox"
                              checked={selectedPerms.has(p.id)}
                              onChange={() => togglePerm(p.id)}
                              style={{ accentColor: 'var(--primary)' }}
                            />
                          </label>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {showAddModal && (
        <AddRoleModal
          grouped={grouped}
          onClose={() => setShowAddModal(false)}
          onCreated={(role) => { setShowAddModal(false); loadList(); setSelectedRoleId(role.id) }}
          toast={toast}
        />
      )}
    </div>
  )
}

function AddRoleModal({ grouped, onClose, onCreated, toast }) {
  const [label, setLabel] = useState('')
  const [description, setDescription] = useState('')
  const [perms, setPerms] = useState(new Set())
  const [saving, setSaving] = useState(false)

  function togglePerm(pid) {
    setPerms(s => {
      const next = new Set(s)
      if (next.has(pid)) next.delete(pid)
      else next.add(pid)
      return next
    })
  }

  async function handleCreate() {
    if (!label.trim()) { toast.error('Label is required'); return }
    setSaving(true)
    try {
      const res = await fetch('/api/roles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ label, description, permissionIds: Array.from(perms) }),
      })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error || 'Failed'); setSaving(false); return }
      toast.success('Role created')
      onCreated(data.role)
    } catch {
      toast.error('Network error')
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="w-full max-w-2xl rounded-xl border border-[var(--card-border)] bg-[var(--card-bg)] p-6 shadow-xl max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold" style={{ color: 'var(--foreground)' }}>Create New Role</h3>
          <button onClick={onClose} className="p-1 rounded hover:bg-[var(--background)]">
            <X size={16} style={{ color: 'var(--gray-500)' }} />
          </button>
        </div>

        <div className="space-y-3 mb-4">
          <input
            type="text"
            value={label}
            onChange={e => setLabel(e.target.value)}
            placeholder="Role name (e.g. Senior Manager)"
            className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
          />
          <input
            type="text"
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Description (optional)"
            className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
          />
        </div>

        <p className="text-xs font-semibold mb-2" style={{ color: 'var(--gray-500)' }}>Select permissions ({perms.size} selected)</p>
        <div className="flex-1 overflow-y-auto space-y-3 pr-2">
          {Object.entries(grouped).map(([module, list]) => (
            <div key={module} className="rounded-lg border border-[var(--card-border)]">
              <div className="px-3 py-2 border-b border-[var(--card-border)] text-sm font-semibold" style={{ background: 'var(--background)', color: 'var(--foreground)' }}>{module}</div>
              <div className="divide-y divide-[var(--card-border)]">
                {list.map(p => (
                  <label key={p.id} className="flex items-center justify-between px-3 py-2 cursor-pointer">
                    <span className="text-sm" style={{ color: 'var(--foreground)' }}>{p.label}</span>
                    <input type="checkbox" checked={perms.has(p.id)} onChange={() => togglePerm(p.id)} style={{ accentColor: 'var(--primary)' }} />
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-end gap-2 mt-4 pt-3 border-t border-[var(--card-border)]">
          <button onClick={onClose} className="btn btn-sm" style={{ background: 'var(--background)', color: 'var(--foreground)' }}>Cancel</button>
          <button onClick={handleCreate} disabled={saving} className="btn btn-primary btn-sm">
            <Plus size={16} /> {saving ? 'Creating...' : 'Create Role'}
          </button>
        </div>
      </div>
    </div>
  )
}
