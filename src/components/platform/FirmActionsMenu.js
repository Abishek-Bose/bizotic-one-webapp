'use client'

import { useEffect, useState } from 'react'

// Per-row actions for a customer firm: Suspend / Resume / Change plan /
// Extend trial / View-as. Each action opens an inline mini-modal that asks
// for the reason (audit-required) and any action-specific param, then POSTs
// to the matching /api/platform/* endpoint.
export default function FirmActionsMenu({ org, plans, onChange }) {
  const [open, setOpen] = useState(false)
  const [modal, setModal] = useState(null) // null | 'suspend' | 'resume' | 'change-plan' | 'extend-trial' | 'view-as'

  const status = org.subscription?.status
  const isPaused = status === 'PAUSED'

  return (
    <>
      <div style={{ position: 'relative' }}>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          style={{ background: '#0f172a', color: 'white', border: 'none', padding: '4px 10px', borderRadius: 4, fontSize: 12, cursor: 'pointer' }}
        >
          Actions ▾
        </button>
        {open && (
          <>
            <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 40 }} />
            <div style={{ position: 'absolute', right: 0, top: '100%', marginTop: 4, background: 'white', border: '1px solid #cbd5e1', borderRadius: 6, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', zIndex: 41, minWidth: 160 }}>
              {!isPaused && <MenuBtn label="Suspend" onClick={() => { setModal('suspend'); setOpen(false) }} />}
              {isPaused && <MenuBtn label="Resume" onClick={() => { setModal('resume'); setOpen(false) }} />}
              <MenuBtn label="Change plan" onClick={() => { setModal('change-plan'); setOpen(false) }} />
              <MenuBtn label="Extend trial" onClick={() => { setModal('extend-trial'); setOpen(false) }} />
              <MenuBtn label="View as user" onClick={() => { setModal('view-as'); setOpen(false) }} />
            </div>
          </>
        )}
      </div>
      {modal && (
        <ActionModal
          kind={modal}
          org={org}
          plans={plans}
          onClose={() => setModal(null)}
          onSuccess={() => { setModal(null); onChange?.() }}
        />
      )}
    </>
  )
}

function MenuBtn({ label, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{ display: 'block', width: '100%', textAlign: 'left', background: 'transparent', border: 'none', padding: '8px 14px', fontSize: 13, cursor: 'pointer', color: '#0f172a' }}
      onMouseEnter={(e) => { e.currentTarget.style.background = '#f1f5f9' }}
      onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
    >
      {label}
    </button>
  )
}

function ActionModal({ kind, org, plans, onClose, onSuccess }) {
  const [reason, setReason] = useState('')
  const [planId, setPlanId] = useState(org.subscription?.plan?.id || '')
  const [days, setDays] = useState(14)
  const [users, setUsers] = useState(null)
  const [userId, setUserId] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [err, setErr] = useState(null)

  // Load org users when the view-as modal mounts. ActionModal is unmounted
  // and remounted on each open, so deps can be empty-ish here.
  useEffect(() => {
    if (kind !== 'view-as') return
    let cancelled = false
    fetch(`/api/platform/organizations/${org.id}/users`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (!cancelled) setUsers(d?.users || []) })
      .catch(() => { if (!cancelled) setUsers([]) })
    return () => { cancelled = true }
  }, [kind, org.id])

  async function submit() {
    setSubmitting(true)
    setErr(null)
    try {
      let url, body
      switch (kind) {
        case 'suspend':
          url = `/api/platform/organizations/${org.id}/suspend`
          body = { reason }
          break
        case 'resume':
          url = `/api/platform/organizations/${org.id}/resume`
          body = { reason }
          break
        case 'change-plan':
          if (!planId) { setErr('Pick a plan'); setSubmitting(false); return }
          url = `/api/platform/organizations/${org.id}/change-plan`
          body = { planId, reason }
          break
        case 'extend-trial':
          url = `/api/platform/organizations/${org.id}/extend-trial`
          body = { days: Number(days), reason }
          break
        case 'view-as':
          if (!userId) { setErr('Pick a user'); setSubmitting(false); return }
          url = `/api/platform/organizations/${org.id}/view-as`
          body = { userId, reason }
          break
        default: return
      }
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { setErr(data?.error || `Request failed (${res.status})`); setSubmitting(false); return }
      if (kind === 'view-as' && data?.redirect) {
        window.location.href = data.redirect
        return
      }
      onSuccess?.()
    } catch (e) {
      setErr(e?.message || 'Request failed')
      setSubmitting(false)
    }
  }

  const titles = {
    suspend: 'Suspend firm',
    resume: 'Resume firm',
    'change-plan': 'Change plan',
    'extend-trial': 'Extend trial',
    'view-as': 'View as user',
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.5)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ background: 'white', borderRadius: 8, padding: 24, width: 440, maxWidth: '90vw' }}>
        <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>{titles[kind]}</h3>
        <p style={{ fontSize: 13, color: '#64748b', marginBottom: 16 }}>{org.name} · {org.slug}</p>

        {kind === 'change-plan' && (
          <label style={{ display: 'block', marginBottom: 12 }}>
            <span style={{ display: 'block', fontSize: 12, color: '#64748b', marginBottom: 4 }}>Plan</span>
            <select value={planId} onChange={(e) => setPlanId(e.target.value)}
              style={{ width: '100%', padding: '8px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 14 }}>
              <option value="">Select…</option>
              {plans.map((p) => (
                <option key={p.id} value={p.id}>{p.code} · {p.cycle} · ₹{(p.amount / 100).toLocaleString('en-IN')}</option>
              ))}
            </select>
          </label>
        )}

        {kind === 'extend-trial' && (
          <label style={{ display: 'block', marginBottom: 12 }}>
            <span style={{ display: 'block', fontSize: 12, color: '#64748b', marginBottom: 4 }}>Days to add (1–90)</span>
            <input type="number" min={1} max={90} value={days} onChange={(e) => setDays(e.target.value)}
              style={{ width: '100%', padding: '8px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 14 }} />
          </label>
        )}

        {kind === 'view-as' && (
          <label style={{ display: 'block', marginBottom: 12 }}>
            <span style={{ display: 'block', fontSize: 12, color: '#64748b', marginBottom: 4 }}>User to impersonate</span>
            <select value={userId} onChange={(e) => setUserId(e.target.value)}
              style={{ width: '100%', padding: '8px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 14 }}
              disabled={users === null}>
              <option value="">{users === null ? 'Loading…' : 'Select…'}</option>
              {(users || []).map((u) => (
                <option key={u.id} value={u.id}>{u.name} · {u.email} ({u.role})</option>
              ))}
            </select>
          </label>
        )}

        <label style={{ display: 'block', marginBottom: 16 }}>
          <span style={{ display: 'block', fontSize: 12, color: '#64748b', marginBottom: 4 }}>
            Reason {kind === 'view-as' ? '(captured in audit log)' : '(captured in audit log)'}
          </span>
          <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3}
            placeholder="e.g. Customer ticket #1234"
            style={{ width: '100%', padding: '8px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 14, fontFamily: 'inherit', resize: 'vertical' }} />
        </label>

        {err && <div style={{ background: '#fee2e2', color: '#991b1b', padding: 8, borderRadius: 4, fontSize: 13, marginBottom: 12 }}>{err}</div>}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button type="button" onClick={onClose}
            style={{ padding: '8px 14px', border: '1px solid #cbd5e1', background: 'white', borderRadius: 4, fontSize: 13, cursor: 'pointer' }}>
            Cancel
          </button>
          <button type="button" onClick={submit} disabled={submitting}
            style={{ padding: '8px 14px', border: 'none', background: '#0f172a', color: 'white', borderRadius: 4, fontSize: 13, cursor: submitting ? 'wait' : 'pointer', fontWeight: 600 }}>
            {submitting ? 'Working…' : 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  )
}
