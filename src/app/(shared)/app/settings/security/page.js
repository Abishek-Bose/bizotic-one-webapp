'use client'

import { useEffect, useState } from 'react'
import PageHeader from '@/components/PageHeader'
import { useToast } from '@/components/Toast'
import { ShieldCheck, ShieldOff, Copy, Check } from 'lucide-react'

// /app/settings/security — currently exposes only the 2FA toggle. Passkey /
// session management will land here in follow-up PRs.
export default function SecuritySettingsPage() {
  const toast = useToast()
  const [me, setMe] = useState(null)
  const [loading, setLoading] = useState(true)

  // Enrollment state (only populated mid-enrollment)
  const [enrollment, setEnrollment] = useState(null) // { qrDataUrl, otpauthUri, secret, recoveryCodes }
  const [verifyCode, setVerifyCode] = useState('')
  const [enrollBusy, setEnrollBusy] = useState(false)
  const [copiedSecret, setCopiedSecret] = useState(false)

  // Disable flow
  const [disabling, setDisabling] = useState(false)
  const [disablePassword, setDisablePassword] = useState('')
  const [showDisableModal, setShowDisableModal] = useState(false)

  async function loadMe() {
    setLoading(true)
    try {
      const res = await fetch('/api/auth/me')
      const data = await res.json()
      setMe(data?.user || null)
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { loadMe() }, [])

  async function startEnroll() {
    setEnrollBusy(true)
    try {
      const res = await fetch('/api/auth/mfa/enroll', { method: 'POST' })
      const data = await res.json()
      if (!res.ok) {
        toast(data.error || 'Could not start enrollment', 'error')
        return
      }
      setEnrollment(data)
    } finally {
      setEnrollBusy(false)
    }
  }

  async function confirmEnroll() {
    setEnrollBusy(true)
    try {
      const res = await fetch('/api/auth/mfa/verify-enroll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: verifyCode }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast(data.error || 'Code incorrect', 'error')
        return
      }
      toast('Two-factor authentication enabled', 'success')
      setEnrollment(null)
      setVerifyCode('')
      loadMe()
    } finally {
      setEnrollBusy(false)
    }
  }

  function cancelEnroll() {
    setEnrollment(null)
    setVerifyCode('')
  }

  async function disable2fa() {
    if (!disablePassword) return
    setDisabling(true)
    try {
      const res = await fetch('/api/auth/mfa/disable', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: disablePassword }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast(data.error || 'Could not disable 2FA', 'error')
        return
      }
      toast('Two-factor authentication disabled', 'success')
      setShowDisableModal(false)
      setDisablePassword('')
      loadMe()
    } finally {
      setDisabling(false)
    }
  }

  async function copySecret() {
    if (!enrollment?.secret) return
    try {
      await navigator.clipboard.writeText(enrollment.secret)
      setCopiedSecret(true)
      setTimeout(() => setCopiedSecret(false), 1500)
    } catch {
      toast('Could not copy to clipboard', 'error')
    }
  }

  function downloadRecoveryCodes() {
    if (!enrollment?.recoveryCodes) return
    const content = [
      'Bizotic One — Two-factor recovery codes',
      '',
      'Save these somewhere safe (password manager, printed and locked away).',
      "Each code works exactly once if you lose access to your authenticator.",
      '',
      ...enrollment.recoveryCodes,
    ].join('\n')
    const blob = new Blob([content], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'bizotic-recovery-codes.txt'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      <PageHeader breadcrumb={['Home', 'Settings', 'Security']} title="Security" />

      <div className="card">
        <div className="card-body space-y-4">
          <div className="flex items-start gap-4">
            <span
              className={`flex h-12 w-12 items-center justify-center rounded-xl ${
                me?.mfaEnabled ? 'bg-(--success-light) text-(--success)' : 'bg-(--light-500) text-(--gray-500)'
              }`}
            >
              {me?.mfaEnabled ? <ShieldCheck size={22} /> : <ShieldOff size={22} />}
            </span>
            <div className="flex-1">
              <h3 className="text-base font-semibold text-foreground">Two-factor authentication</h3>
              <p className="mt-1 text-sm text-(--body-color)">
                {me?.mfaEnabled
                  ? 'Active. You\'ll be asked for a 6-digit code from your authenticator app every time you sign in.'
                  : 'Add a second step at sign-in using Google Authenticator, Authy, 1Password, or any TOTP app.'}
              </p>
            </div>
            {!loading && !enrollment && (
              me?.mfaEnabled ? (
                <button
                  type="button"
                  onClick={() => setShowDisableModal(true)}
                  className="btn btn-outline-danger"
                >
                  Disable 2FA
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startEnroll}
                  disabled={enrollBusy}
                  className="btn btn-primary"
                >
                  {enrollBusy ? 'Starting…' : 'Enable 2FA'}
                </button>
              )
            )}
          </div>
        </div>
      </div>

      {/* Enrollment panel */}
      {enrollment && (
        <div className="card">
          <div className="card-body space-y-5">
            <div>
              <h3 className="text-base font-semibold text-foreground">Step 1 — Scan this QR code</h3>
              <p className="mt-1 text-sm text-(--body-color)">
                Open your authenticator app and add a new account using the QR code below.
              </p>
            </div>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <img
                src={enrollment.qrDataUrl}
                alt="Scan with your authenticator app"
                className="size-44 rounded-lg border border-(--card-border) bg-white p-2"
              />
              <div className="flex-1 space-y-2">
                <p className="text-xs text-(--gray-500)">
                  Can&apos;t scan? Enter this secret manually instead:
                </p>
                <div className="flex items-stretch rounded-lg border border-(--card-border) bg-(--card-bg)">
                  <code className="flex-1 px-3 py-2 text-sm font-mono break-all text-foreground">
                    {enrollment.secret}
                  </code>
                  <button
                    type="button"
                    onClick={copySecret}
                    className="flex items-center gap-1.5 border-l border-(--card-border) bg-(--light-300) px-3 text-sm text-(--gray-500) hover:text-foreground"
                  >
                    {copiedSecret ? <Check size={14} /> : <Copy size={14} />}
                    {copiedSecret ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>
            </div>

            <div className="border-t border-(--card-border) pt-5">
              <h3 className="text-base font-semibold text-foreground">Step 2 — Save your recovery codes</h3>
              <p className="mt-1 text-sm text-(--body-color)">
                Each code works exactly once if you lose access to your authenticator. Save them now —
                we can&apos;t show them again.
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg bg-(--light-300) p-4 font-mono text-sm text-foreground">
                {enrollment.recoveryCodes.map((c) => <span key={c}>{c}</span>)}
              </div>
              <button
                type="button"
                onClick={downloadRecoveryCodes}
                className="mt-3 btn btn-outline-primary"
              >
                Download as .txt
              </button>
            </div>

            <div className="border-t border-(--card-border) pt-5">
              <h3 className="text-base font-semibold text-foreground">Step 3 — Enter the current code</h3>
              <p className="mt-1 mb-3 text-sm text-(--body-color)">
                Confirm everything works by entering the 6-digit code your authenticator is showing right now.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={verifyCode}
                  onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  className="w-40 rounded-lg border border-(--card-border) bg-(--card-bg) px-4 py-2.5 text-center text-lg tracking-widest text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-[rgba(var(--primary-rgb),0.15)]"
                />
                <button
                  type="button"
                  onClick={confirmEnroll}
                  disabled={enrollBusy || verifyCode.length !== 6}
                  className="btn btn-primary"
                >
                  {enrollBusy ? 'Verifying…' : 'Enable 2FA'}
                </button>
                <button
                  type="button"
                  onClick={cancelEnroll}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Disable confirmation modal */}
      {showDisableModal && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4">
          <div className="card w-full max-w-sm overflow-hidden">
            <div className="border-b border-(--card-border) px-5 py-3">
              <h2 className="text-base font-bold text-foreground">Disable two-factor authentication?</h2>
            </div>
            <div className="space-y-3 px-5 py-4">
              <p className="text-sm text-(--body-color)">
                You&apos;ll only need your password to sign in. Re-enter it below to confirm.
              </p>
              <input
                type="password"
                autoFocus
                value={disablePassword}
                onChange={(e) => setDisablePassword(e.target.value)}
                placeholder="Current password"
                className="w-full rounded-lg border border-(--card-border) bg-(--card-bg) px-3 py-2 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-[rgba(var(--primary-rgb),0.15)]"
              />
            </div>
            <div className="flex justify-end gap-2 border-t border-(--card-border) px-5 py-3">
              <button
                type="button"
                onClick={() => { setShowDisableModal(false); setDisablePassword('') }}
                disabled={disabling}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={disable2fa}
                disabled={disabling || !disablePassword}
                className="rounded-lg bg-(--danger) px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
              >
                {disabling ? 'Disabling…' : 'Disable 2FA'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
