'use client'

import { useEffect, useState } from 'react'
import { startRegistration } from '@simplewebauthn/browser'
import PageHeader from '@/components/PageHeader'
import { useToast } from '@/components/Toast'
import { ShieldCheck, ShieldOff, Copy, Check, Key, Trash2, Bell, BellOff } from 'lucide-react'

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

  // Passkey management
  const [passkeys, setPasskeys] = useState([])
  const [passkeyDeviceName, setPasskeyDeviceName] = useState('')
  const [showAddPasskey, setShowAddPasskey] = useState(false)
  const [passkeyBusy, setPasskeyBusy] = useState(false)
  const browserSupportsPasskey =
    typeof window !== 'undefined' &&
    typeof window.PublicKeyCredential !== 'undefined'

  // Web push subscription
  const [pushSubscribed, setPushSubscribed] = useState(false)
  const [pushBusy, setPushBusy] = useState(false)
  const [pushPermission, setPushPermission] = useState('default')
  const browserSupportsPush =
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window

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
  async function loadPasskeys() {
    try {
      const res = await fetch('/api/auth/passkey/list')
      if (!res.ok) return
      const data = await res.json()
      setPasskeys(data.credentials || [])
    } catch {}
  }
  async function loadPushState() {
    if (!browserSupportsPush) return
    try {
      setPushPermission(Notification.permission)
      const res = await fetch('/api/push/subscribe')
      if (!res.ok) return
      const data = await res.json()
      setPushSubscribed(!!data.subscribed)
    } catch {}
  }
  useEffect(() => { loadMe(); loadPasskeys(); loadPushState() }, [])

  // Base64URL → Uint8Array — needed because PushManager.subscribe expects
  // raw bytes for applicationServerKey, not the base64url string the VAPID
  // generator hands out.
  function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
    const raw = atob(base64)
    const out = new Uint8Array(raw.length)
    for (let i = 0; i < raw.length; ++i) out[i] = raw.charCodeAt(i)
    return out
  }

  async function enablePush() {
    setPushBusy(true)
    try {
      const reg = await navigator.serviceWorker.ready
      const perm = await Notification.requestPermission()
      setPushPermission(perm)
      if (perm !== 'granted') {
        toast('Browser denied notification permission', 'error')
        return
      }
      const vapidPub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
      if (!vapidPub) {
        toast('Push not configured on this server', 'error')
        return
      }
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPub),
      })
      const res = await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          endpoint: sub.endpoint,
          keys: sub.toJSON().keys,
          userAgent: navigator.userAgent,
        }),
      })
      if (!res.ok) {
        toast('Could not register push subscription', 'error')
        return
      }
      toast('Browser notifications enabled', 'success')
      setPushSubscribed(true)
    } catch (e) {
      toast(e?.message || 'Could not enable push notifications', 'error')
    } finally {
      setPushBusy(false)
    }
  }

  async function disablePush() {
    setPushBusy(true)
    try {
      const reg = await navigator.serviceWorker.ready
      const sub = await reg.pushManager.getSubscription()
      if (sub) {
        await fetch(`/api/push/subscribe?endpoint=${encodeURIComponent(sub.endpoint)}`, { method: 'DELETE' })
        await sub.unsubscribe()
      }
      toast('Browser notifications disabled', 'success')
      setPushSubscribed(false)
    } catch (e) {
      toast(e?.message || 'Could not disable', 'error')
    } finally {
      setPushBusy(false)
    }
  }

  async function addPasskey() {
    setPasskeyBusy(true)
    try {
      const optionsRes = await fetch('/api/auth/passkey/register/options', { method: 'POST' })
      if (!optionsRes.ok) {
        toast('Could not start passkey enrollment', 'error')
        return
      }
      const options = await optionsRes.json()
      let regResponse
      try {
        regResponse = await startRegistration({ optionsJSON: options })
      } catch (e) {
        // User cancelled / unsupported / authenticator timeout — silently
        // unwind the UI rather than spamming an error toast for the cancel
        // case (most common).
        if (e?.name !== 'NotAllowedError' && e?.name !== 'AbortError') {
          toast(e?.message || 'Could not register passkey', 'error')
        }
        return
      }
      const verifyRes = await fetch('/api/auth/passkey/register/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ response: regResponse, deviceName: passkeyDeviceName.trim() || null }),
      })
      const verifyData = await verifyRes.json()
      if (!verifyRes.ok) {
        toast(verifyData.error || 'Passkey verification failed', 'error')
        return
      }
      toast('Passkey added', 'success')
      setShowAddPasskey(false)
      setPasskeyDeviceName('')
      loadPasskeys()
    } finally {
      setPasskeyBusy(false)
    }
  }

  async function removePasskey(id) {
    try {
      const res = await fetch(`/api/auth/passkey/${id}`, { method: 'DELETE' })
      if (!res.ok) {
        toast('Could not remove passkey', 'error')
        return
      }
      toast('Passkey removed', 'success')
      loadPasskeys()
    } catch {}
  }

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

      {/* Passkey card */}
      <div className="card">
        <div className="card-body space-y-4">
          <div className="flex items-start gap-4">
            <span
              className={`flex h-12 w-12 items-center justify-center rounded-xl ${
                passkeys.length > 0 ? 'bg-(--success-light) text-(--success)' : 'bg-(--light-500) text-(--gray-500)'
              }`}
            >
              <Key size={22} />
            </span>
            <div className="flex-1">
              <h3 className="text-base font-semibold text-foreground">Passkeys</h3>
              <p className="mt-1 text-sm text-(--body-color)">
                {browserSupportsPasskey
                  ? 'Sign in with your fingerprint, face, or a security key instead of typing a password. Each passkey is tied to one device.'
                  : 'This browser doesn\'t support passkeys yet. Try a recent Chrome, Safari, Edge or Firefox.'}
              </p>
            </div>
            {browserSupportsPasskey && !showAddPasskey && (
              <button
                type="button"
                onClick={() => setShowAddPasskey(true)}
                className="btn btn-primary"
              >
                Add a passkey
              </button>
            )}
          </div>

          {showAddPasskey && (
            <div className="rounded-lg border border-(--card-border) bg-(--light-300) p-4 space-y-3">
              <div>
                <label htmlFor="passkey-name" className="mb-1 block text-sm font-medium text-foreground">
                  Name this device <span className="text-(--gray-500)">(optional)</span>
                </label>
                <input
                  id="passkey-name"
                  type="text"
                  maxLength={80}
                  value={passkeyDeviceName}
                  onChange={(e) => setPasskeyDeviceName(e.target.value)}
                  placeholder="e.g. MacBook Pro — Touch ID"
                  className="w-full rounded-lg border border-(--card-border) bg-(--card-bg) px-3 py-2 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-[rgba(var(--primary-rgb),0.15)]"
                />
              </div>
              <p className="text-xs text-(--gray-500)">
                Your browser will prompt you to confirm with your fingerprint, face, security key, or device PIN.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={addPasskey}
                  disabled={passkeyBusy}
                  className="btn btn-primary"
                >
                  {passkeyBusy ? 'Waiting for device…' : 'Register passkey'}
                </button>
                <button
                  type="button"
                  onClick={() => { setShowAddPasskey(false); setPasskeyDeviceName('') }}
                  disabled={passkeyBusy}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {passkeys.length > 0 && (
            <div className="overflow-hidden rounded-lg border border-(--card-border)">
              <ul className="divide-y divide-(--card-border)">
                {passkeys.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground truncate">
                        {p.deviceName || 'Unnamed passkey'}
                      </p>
                      <p className="text-xs text-(--gray-500)">
                        Added {new Date(p.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        {p.lastUsedAt
                          ? ` · last used ${new Date(p.lastUsedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`
                          : ' · never used'}
                        {p.transports?.length ? ` · ${p.transports.join(', ')}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removePasskey(p.id)}
                      className="flex items-center gap-1 text-sm text-(--danger) hover:underline"
                    >
                      <Trash2 size={14} />
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Browser push card */}
      <div className="card">
        <div className="card-body">
          <div className="flex items-start gap-4">
            <span
              className={`flex h-12 w-12 items-center justify-center rounded-xl ${
                pushSubscribed ? 'bg-(--success-light) text-(--success)' : 'bg-(--light-500) text-(--gray-500)'
              }`}
            >
              {pushSubscribed ? <Bell size={22} /> : <BellOff size={22} />}
            </span>
            <div className="flex-1">
              <h3 className="text-base font-semibold text-foreground">Browser notifications</h3>
              <p className="mt-1 text-sm text-(--body-color)">
                {!browserSupportsPush
                  ? 'This browser doesn\'t support push notifications. Try a recent Chrome, Edge, Firefox or Safari.'
                  : pushPermission === 'denied'
                    ? 'Notifications are blocked for this site. Re-enable them in your browser settings to receive push alerts.'
                    : pushSubscribed
                      ? 'On. You\'ll get a system notification on this device whenever something needs your attention — even when the tab is closed.'
                      : 'Get instant alerts about new tasks, overdue invoices, leave decisions and more, even when Bizotic is closed.'}
              </p>
            </div>
            {browserSupportsPush && pushPermission !== 'denied' && (
              pushSubscribed ? (
                <button
                  type="button"
                  onClick={disablePush}
                  disabled={pushBusy}
                  className="btn btn-outline-danger"
                >
                  {pushBusy ? 'Working…' : 'Disable'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={enablePush}
                  disabled={pushBusy}
                  className="btn btn-primary"
                >
                  {pushBusy ? 'Waiting for browser…' : 'Enable notifications'}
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
