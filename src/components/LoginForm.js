'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { startAuthentication } from '@simplewebauthn/browser'
import { CheckCircle2, Eye, EyeOff, Mail, ShieldCheck, Key } from 'lucide-react'

const DASHBOARD_MAP = {
  admin: '/admin/dashboard',
  'sub-admin': '/admin/dashboard',
  bdm: '/bdm/dashboard',
  team_leader: '/leader/dashboard',
  team_member: '/member/dashboard',
  platform_owner: '/platform/customers',
}

function destinationFor(data) {
  const dashboard = DASHBOARD_MAP[data.user?.role] || '/login'
  return data.onboardingRequired ? '/onboarding' : dashboard
}

export default function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [error, setError] = useState('')
  // When the login API returns code: 'EMAIL_UNVERIFIED' we render a "Resend"
  // CTA next to the error so the user can recover without bouncing through
  // signup again.
  const [unverified, setUnverified] = useState(false)
  const [resending, setResending] = useState(false)
  const [resent, setResent] = useState(false)
  const [loading, setLoading] = useState(false)
  // Sprint 3 PR 3: if /api/auth/login returns requiresMfa, we stash the
  // challenge token and switch the form into "enter your 2FA code" mode.
  const [mfaChallenge, setMfaChallenge] = useState('')
  const [mfaCode, setMfaCode] = useState('')
  const [useRecovery, setUseRecovery] = useState(false)
  // Sprint 3 Passkey PR: only render the passkey button when the browser
  // actually supports the WebAuthn API. Lives on `window`, so check inside
  // useEffect to keep it SSR-safe.
  const [passkeySupported, setPasskeySupported] = useState(false)
  const [passkeyBusy, setPasskeyBusy] = useState(false)
  // Only request browser geolocation on a real user submit, not on first
  // render. Avoids surprising the user with a permission prompt before they
  // intend to log in.
  const userInteracted = useRef(false)

  const logoutSuccess = searchParams.get('logout') === '1'
  const verifiedFlash = searchParams.get('verified') === '1'
  const resetFlash = searchParams.get('reset') === '1'
  const verifyExpired = searchParams.get('verify') === 'expired'

  useEffect(() => {
    if (!logoutSuccess && !verifiedFlash && !resetFlash && !verifyExpired) return
    const timer = setTimeout(() => router.replace('/login', { scroll: false }), 5000)
    return () => clearTimeout(timer)
  }, [logoutSuccess, verifiedFlash, resetFlash, verifyExpired, router])

  useEffect(() => {
    setPasskeySupported(
      typeof window !== 'undefined' && typeof window.PublicKeyCredential !== 'undefined'
    )
  }, [])

  function tryGetCoords() {
    return new Promise((resolve) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation || !userInteracted.current) {
        resolve(null)
        return
      }
      let settled = false
      const done = (val) => { if (!settled) { settled = true; resolve(val) } }
      navigator.geolocation.getCurrentPosition(
        (pos) => done({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => done(null),
        { timeout: 5000, maximumAge: 60000, enableHighAccuracy: false }
      )
      setTimeout(() => done(null), 6000)
    })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setUnverified(false)
    setResent(false)
    setLoading(true)
    userInteracted.current = true

    try {
      const coords = await tryGetCoords()
      const payload = { email, password, rememberMe }
      if (coords) {
        payload.lat = coords.lat
        payload.lng = coords.lng
      }

      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Login failed')
        if (data.code === 'EMAIL_UNVERIFIED') setUnverified(true)
        setLoading(false)
        return
      }

      if (data.requiresMfa) {
        setMfaChallenge(data.mfaChallenge)
        setLoading(false)
        return
      }

      window.location.href = destinationFor(data)
    } catch {
      setError('Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  async function handleMfaSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const res = await fetch('/api/auth/mfa/verify-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mfaChallenge, code: mfaCode, rememberMe }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Code incorrect')
        setLoading(false)
        return
      }
      window.location.href = destinationFor(data)
    } catch {
      setError('Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  function backToCredentials() {
    setMfaChallenge('')
    setMfaCode('')
    setUseRecovery(false)
    setError('')
  }

  async function handlePasskey() {
    setError('')
    if (!email) {
      setError('Enter your email first so we can find your passkey.')
      return
    }
    setPasskeyBusy(true)
    userInteracted.current = true
    try {
      const coords = await tryGetCoords()
      const optionsRes = await fetch('/api/auth/passkey/login/options', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      if (!optionsRes.ok) {
        setError('Could not start passkey sign-in.')
        return
      }
      const options = await optionsRes.json()

      let assertion
      try {
        assertion = await startAuthentication({ optionsJSON: options })
      } catch (e) {
        // NotAllowedError fires on user cancel and on "no matching credential
        // available" — both look identical from JS, so use a generic message.
        if (e?.name !== 'NotAllowedError' && e?.name !== 'AbortError') {
          setError(e?.message || 'Passkey sign-in was cancelled.')
        }
        return
      }

      const verifyRes = await fetch('/api/auth/passkey/login/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          response: assertion,
          rememberMe,
          ...(coords ? { lat: coords.lat, lng: coords.lng } : {}),
        }),
      })
      const verifyData = await verifyRes.json()
      if (!verifyRes.ok) {
        setError(verifyData.error || 'Passkey sign-in failed.')
        if (verifyData.code === 'EMAIL_UNVERIFIED') setUnverified(true)
        return
      }
      window.location.href = destinationFor(verifyData)
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setPasskeyBusy(false)
    }
  }

  async function handleResend() {
    if (!email) return
    setResending(true)
    try {
      await fetch('/api/auth/verify/resend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      setResent(true)
    } catch {
      // The endpoint always 200s; if the network itself fails, just stay quiet.
    } finally {
      setResending(false)
    }
  }

  const inputGroupClass =
    'flex items-stretch rounded-lg border border-(--card-border) bg-(--card-bg) transition-all focus-within:border-primary focus-within:ring-2 focus-within:ring-[rgba(var(--primary-rgb),0.15)]'
  const inputClass =
    'w-full rounded-l-lg bg-transparent px-4 py-2.5 text-sm text-foreground placeholder-(--gray-500) outline-none'
  const iconSlotClass =
    'flex items-center justify-center rounded-r-lg border-l border-(--card-border) bg-(--light-300) px-3 text-(--gray-500)'

  // ── MFA challenge view ─────────────────────────────────────────────
  if (mfaChallenge) {
    return (
      <form onSubmit={handleMfaSubmit} className="w-full space-y-4">
        <div className="flex flex-col items-center gap-2 pb-2 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-light text-primary">
            <ShieldCheck size={22} />
          </span>
          <h3 className="text-lg font-semibold text-foreground">Two-factor authentication</h3>
          <p className="text-sm text-(--body-color)">
            {useRecovery
              ? 'Enter one of your 12-character recovery codes.'
              : 'Open your authenticator app and enter the 6-digit code.'}
          </p>
        </div>

        {error && (
          <div className="rounded-lg border border-(--danger) bg-(--danger-light) px-4 py-3 text-sm text-(--danger)">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="mfa-code" className="mb-1.5 block text-sm font-medium text-foreground">
            {useRecovery ? 'Recovery code' : 'Authentication code'}
          </label>
          <input
            id="mfa-code"
            type="text"
            inputMode={useRecovery ? 'text' : 'numeric'}
            autoComplete="one-time-code"
            autoFocus
            required
            value={mfaCode}
            onChange={(e) => setMfaCode(e.target.value)}
            placeholder={useRecovery ? 'XXXX-XXXX-XXXX' : '000000'}
            maxLength={useRecovery ? 14 : 6}
            className="w-full rounded-lg border border-(--card-border) bg-(--card-bg) px-4 py-3 text-center text-lg tracking-widest text-foreground placeholder-(--gray-500) outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-[rgba(var(--primary-rgb),0.15)]"
          />
        </div>

        <button
          type="submit"
          disabled={loading || !mfaCode}
          className="w-full cursor-pointer rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? 'Verifying…' : 'Verify and sign in'}
        </button>

        <div className="flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={() => { setUseRecovery((v) => !v); setMfaCode(''); setError('') }}
            className="cursor-pointer text-primary hover:underline"
          >
            {useRecovery ? 'Back to authenticator code' : 'Use a recovery code instead'}
          </button>
          <button
            type="button"
            onClick={backToCredentials}
            className="cursor-pointer text-(--gray-500) hover:underline"
          >
            Sign in as a different user
          </button>
        </div>
      </form>
    )
  }

  // ── Credentials view ───────────────────────────────────────────────
  return (
    <form onSubmit={handleSubmit} className="w-full space-y-4">
      {logoutSuccess && (
        <div className="flex items-center gap-2 rounded-lg border border-(--success) bg-(--success-light) px-4 py-3 text-sm text-(--success)">
          <CheckCircle2 size={16} />
          Logged out successfully
        </div>
      )}
      {verifiedFlash && (
        <div className="flex items-center gap-2 rounded-lg border border-(--success) bg-(--success-light) px-4 py-3 text-sm text-(--success)">
          <CheckCircle2 size={16} />
          Email verified. You can sign in now.
        </div>
      )}
      {resetFlash && (
        <div className="flex items-center gap-2 rounded-lg border border-(--success) bg-(--success-light) px-4 py-3 text-sm text-(--success)">
          <CheckCircle2 size={16} />
          Password updated. Sign in with your new password.
        </div>
      )}
      {verifyExpired && (
        <div className="rounded-lg border border-(--warning) bg-(--warning-light) px-4 py-3 text-sm text-(--warning)">
          That verification link has expired. Sign in and we&apos;ll send a new one.
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-(--danger) bg-(--danger-light) px-4 py-3 text-sm text-(--danger)">
          {error}
          {unverified && (
            <div className="mt-2">
              {resent ? (
                <span className="font-medium text-(--success)">
                  Verification email sent. Check your inbox.
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resending || !email}
                  className="cursor-pointer font-medium text-(--danger) underline disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {resending ? 'Sending…' : 'Resend verification email'}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      <div>
        <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-foreground">
          Email Address
        </label>
        <div className={inputGroupClass}>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@bizotic.in"
            className={inputClass}
          />
          <span className={iconSlotClass}>
            <Mail size={16} />
          </span>
        </div>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor="password" className="block text-sm font-medium text-foreground">
            Password
          </label>
          <Link
            href="/forgot-password"
            className="text-sm font-medium text-primary hover:underline"
          >
            Forgot password?
          </Link>
        </div>
        <div className={inputGroupClass}>
          <input
            id="password"
            type={showPassword ? 'text' : 'password'}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            className={inputClass}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className={`${iconSlotClass} cursor-pointer transition-colors hover:text-foreground`}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>

      <label className="flex cursor-pointer select-none items-center gap-2 text-sm text-(--body-color)">
        <input
          type="checkbox"
          checked={rememberMe}
          onChange={(e) => setRememberMe(e.target.checked)}
          className="size-4 cursor-pointer rounded border-(--card-border) text-primary focus:ring-[rgba(var(--primary-rgb),0.3)]"
        />
        Remember me for 30 days
      </label>

      <button
        type="submit"
        disabled={loading}
        className="w-full cursor-pointer rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? 'Signing in...' : 'Sign In'}
      </button>

      {passkeySupported && (
        <>
          <div className="flex items-center gap-3 text-xs uppercase tracking-wider text-(--gray-500)">
            <span className="h-px flex-1 bg-(--card-border)" />
            <span>or</span>
            <span className="h-px flex-1 bg-(--card-border)" />
          </div>
          <button
            type="button"
            onClick={handlePasskey}
            disabled={passkeyBusy || loading}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-(--card-border) bg-(--card-bg) px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-(--light-300) disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Key size={16} />
            {passkeyBusy ? 'Waiting for device…' : 'Sign in with passkey'}
          </button>
        </>
      )}

      <p className="text-center text-xs text-(--gray-500)">
        We may ask for your location to mark attendance. You can decline.
      </p>

      <p className="pt-1 text-center text-sm text-(--body-color)">
        Don&apos;t have an account?{' '}
        <Link
          href="/signup"
          className="font-medium text-primary hover:underline"
        >
          Start a free trial
        </Link>
      </p>
      <p className="text-center text-xs text-(--gray-500)">
        Trouble signing in?{' '}
        <a href="mailto:support@bizotic.in" className="underline">
          Contact support
        </a>
      </p>
    </form>
  )
}
