'use client'

import { useEffect, useMemo, useState } from 'react'
import { Save, Eye, EyeOff, RotateCcw } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import { useToast } from '@/components/Toast'
import { adminSections } from '@/components/Sidebar'

// Items the user can toggle but admin shouldn't accidentally hide — same set
// the API enforces on save. We render their checkboxes as disabled instead of
// silently ignoring them so admin can SEE why the toggle is locked.
const PROTECTED_KEYS = new Set([
  'SYSTEM',
  'SYSTEM::Privacy Settings',
  'SYSTEM::Roles & Permissions',
  'MAIN MENU',
  'MAIN MENU::Dashboard',
])

function keyForGroup(group) {
  return group.label
}
function keyForItem(group, item) {
  return `${group.label}::${item.label}`
}
function keyForChild(group, item, child) {
  return `${group.label}::${item.label}::${child.label}`
}

// Walks the admin sidebar tree and returns every key the user could toggle.
// Used to compute "all hidden / all visible" buttons.
function collectAllKeys(sections) {
  const keys = []
  for (const g of sections) {
    keys.push(keyForGroup(g))
    for (const link of g.links) {
      keys.push(keyForItem(g, link))
      if (Array.isArray(link.children)) {
        for (const c of link.children) {
          keys.push(keyForChild(g, link, c))
        }
      }
    }
  }
  return keys
}

export default function PrivacySettingsPage() {
  const toast = useToast()
  const [hidden, setHidden] = useState(() => new Set())
  const [original, setOriginal] = useState(() => new Set())
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetch('/api/privacy-settings')
      .then(r => r.ok ? r.json() : { hiddenKeys: [] })
      .then(d => {
        if (cancelled) return
        const set = new Set(d.hiddenKeys || [])
        setHidden(set)
        setOriginal(new Set(set))
      })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  const allKeys = useMemo(() => collectAllKeys(adminSections), [])

  function isHidden(key) { return hidden.has(key) }
  function isProtected(key) { return PROTECTED_KEYS.has(key) }

  function toggle(key) {
    if (isProtected(key)) return
    setHidden(prev => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  function hideAll() {
    setHidden(new Set(allKeys.filter(k => !isProtected(k))))
  }
  function showAll() {
    setHidden(new Set())
  }
  function reset() {
    setHidden(new Set(original))
  }

  async function save() {
    setSaving(true)
    try {
      const res = await fetch('/api/privacy-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hiddenKeys: Array.from(hidden) }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Save failed')
        return
      }
      const next = new Set(data.hiddenKeys || [])
      setHidden(next)
      setOriginal(new Set(next))
      toast.success('Privacy settings saved')
      // Tell the live sidebar to refetch without a full page reload.
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('privacy-settings-updated'))
      }
    } catch {
      toast.error('Network error')
    } finally {
      setSaving(false)
    }
  }

  const dirty = useMemo(() => {
    if (hidden.size !== original.size) return true
    for (const k of hidden) if (!original.has(k)) return true
    return false
  }, [hidden, original])

  const totalHidden = hidden.size
  const totalToggleable = allKeys.filter(k => !isProtected(k)).length

  return (
    <div className="space-y-6">
      <PageHeader breadcrumb={['Home', 'System', 'Privacy Settings']} title="Privacy Settings">
        <button
          onClick={showAll}
          disabled={loading || saving}
          className="flex items-center gap-2 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--primary-light)] disabled:opacity-50"
        >
          <Eye size={14} /> Show all
        </button>
        <button
          onClick={hideAll}
          disabled={loading || saving}
          className="flex items-center gap-2 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--primary-light)] disabled:opacity-50"
        >
          <EyeOff size={14} /> Hide all
        </button>
        <button
          onClick={reset}
          disabled={loading || saving || !dirty}
          className="flex items-center gap-2 rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-1.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--primary-light)] disabled:opacity-50"
        >
          <RotateCcw size={14} /> Reset
        </button>
        <button
          onClick={save}
          disabled={loading || saving || !dirty}
          className="flex items-center gap-2 btn btn-primary disabled:opacity-50"
        >
          <Save size={14} /> {saving ? 'Saving…' : 'Save'}
        </button>
      </PageHeader>

      <div className="rounded-lg border border-[var(--card-border)] bg-[var(--background)]/50 p-3 text-sm text-[var(--gray-500)]">
        Untick what you want to hide from the sidebar. Hides apply to <strong>everyone</strong> (admin, BDM, leader, member). The page itself still loads if accessed by URL — use Roles &amp; Permissions for access control. {totalHidden} of {totalToggleable} entries hidden.
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-32 rounded-lg animate-pulse" style={{ background: 'var(--gray-100)' }} />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {adminSections.map(group => {
            const gk = keyForGroup(group)
            const groupVisible = !isHidden(gk)
            const groupProtected = isProtected(gk)
            return (
              <div key={gk} className="card overflow-hidden">
                <div className="flex items-center justify-between border-b border-[var(--card-border)] bg-[var(--background)]/40 px-4 py-3">
                  <label className="flex items-center gap-3 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={groupVisible}
                      disabled={groupProtected}
                      onChange={() => toggle(gk)}
                      className="h-4 w-4"
                    />
                    <span className="text-sm font-bold text-[var(--foreground)] tracking-wide">
                      {group.label}
                    </span>
                    {groupProtected && (
                      <span className="rounded-full bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 text-xs text-amber-700 dark:text-amber-300">
                        Locked
                      </span>
                    )}
                    {!groupVisible && !groupProtected && (
                      <span className="rounded-full bg-red-50 dark:bg-red-950/40 px-2 py-0.5 text-xs text-red-700 dark:text-red-300">
                        Group hidden
                      </span>
                    )}
                  </label>
                </div>

                <div className="divide-y divide-[var(--card-border)]">
                  {group.links.map(link => {
                    const ik = keyForItem(group, link)
                    const itemHidden = !groupVisible || isHidden(ik)
                    const itemProtected = isProtected(ik) || groupProtected
                    return (
                      <div key={ik} className="px-4 py-2.5">
                        <label className="flex items-center gap-3 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={!isHidden(ik) && groupVisible}
                            disabled={itemProtected || !groupVisible}
                            onChange={() => toggle(ik)}
                            className="h-4 w-4 ml-6"
                          />
                          <span className={`text-sm ${itemHidden ? 'text-[var(--gray-500)]' : 'text-[var(--foreground)]'}`}>
                            {link.label}
                          </span>
                          {itemProtected && (
                            <span className="rounded-full bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 text-xs text-amber-700 dark:text-amber-300">
                              Locked
                            </span>
                          )}
                        </label>

                        {Array.isArray(link.children) && link.children.length > 0 && (
                          <div className="mt-2 ml-12 space-y-1.5">
                            {link.children.map(child => {
                              const ck = keyForChild(group, link, child)
                              const childHiddenOrParent = !groupVisible || isHidden(ik) || isHidden(ck)
                              const childProtected = isProtected(ck) || itemProtected || isHidden(ik)
                              return (
                                <label key={ck} className="flex items-center gap-3 cursor-pointer select-none">
                                  <input
                                    type="checkbox"
                                    checked={!isHidden(ck) && !isHidden(ik) && groupVisible}
                                    disabled={childProtected}
                                    onChange={() => toggle(ck)}
                                    className="h-3.5 w-3.5"
                                  />
                                  <span className={`text-xs ${childHiddenOrParent ? 'text-[var(--gray-500)]' : 'text-[var(--foreground)]'}`}>
                                    {child.label}
                                  </span>
                                </label>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}

      <div className="flex justify-end gap-2 border-t border-[var(--card-border)] pt-4">
        <button
          onClick={reset}
          disabled={loading || saving || !dirty}
          className="rounded-lg bg-[var(--background)] px-4 py-2 text-sm font-medium text-[var(--gray-500)] hover:bg-[var(--gray-100)] disabled:opacity-50"
        >
          Reset
        </button>
        <button
          onClick={save}
          disabled={loading || saving || !dirty}
          className="btn btn-primary disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save Changes'}
        </button>
      </div>
    </div>
  )
}
