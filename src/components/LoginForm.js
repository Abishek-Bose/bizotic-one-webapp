'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { CheckCircle2, Eye, EyeOff, Mail } from 'lucide-react'

const DASHBOARD_MAP = {
  admin: '/admin/dashboard',
  'sub-admin': '/admin/dashboard',
  bdm: '/bdm/dashboard',
  team_leader: '/leader/dashboard',
  team_member: '/member/dashboard',
  platform_owner: '/platform/customers',
}

export default function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  // Geolocation prefetch state — coordsRef.current holds the resolved
  // coords once GPS replies; coordsPromiseRef holds the in-flight prefetch
  // promise so a fast clicker can await it instead of re-issuing the request.
  const coordsRef = useRef(null)
  const coordsPromiseRef = useRef(null)
  const [locating, setLocating] = useState(false)

  const logoutSuccess = searchParams.get('logout') === '1'

  useEffect(() => {
    if (!logoutSuccess) return
    const timer = setTimeout(() => router.replace('/login', { scroll: false }), 4000)
    return () => clearTimeout(timer)
  }, [logoutSuccess, router])

  // Prefetch geolocation as soon as the form mounts.
  // - Desktop / laptop: browser uses Wi-Fi triangulation, typically sub-second
  //   to resolve. Even so, if the user clicked Sign In before the prefetch
  //   returns, we'd send coords=null — and that was the actual bug behind
  //   the "click 2-3 times to log in" pattern: first click raced past the
  //   prefetch and the gate had no geo to match.
  // - Mobile: GPS cold-lock is 5-10s. Same race, slower.
  //
  // We resolve a long single timeout (22s outer cap) and `enableHighAccuracy:
  // true` so the position fed to the server gate is precise enough to fall
  // inside small (~150m) office geofences instead of bouncing in/out from
  // Wi-Fi-only triangulation error (typically ±200-500m without GPS).
  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return
    setLocating(true)
    coordsPromiseRef.current = new Promise(resolve => {
      let settled = false
      const done = val => {
        if (settled) return
        settled = true
        setLocating(false)
        if (val) coordsRef.current = val
        resolve(val)
      }
      try {
        navigator.geolocation.getCurrentPosition(
          pos => done({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
          () => done(null),
          { timeout: 20000, maximumAge: 60000, enableHighAccuracy: true },
        )
      } catch {
        done(null)
      }
      setTimeout(() => done(null), 22000)
    })
  }, [])

  // Used by handleSubmit. Returns coords immediately if the prefetch already
  // resolved; otherwise BLOCKS until the prefetch finishes (the prefetch has
  // its own 22s self-timeout, so this can't hang forever). Blocking is the
  // correct behaviour — previously we'd race-timeout and send null, forcing
  // the user to click Sign In a second time once coords had arrived. Now the
  // first click works, just showing "Getting location…" on the button while
  // it waits.
  async function waitForCoords() {
    if (coordsRef.current) return coordsRef.current
    if (!coordsPromiseRef.current) return null
    return await coordsPromiseRef.current
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const coords = await waitForCoords()
      const payload = { email, password }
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
        setLoading(false)
        return
      }

      const dashboard = DASHBOARD_MAP[data.user.role] || '/login'
      window.location.href = data.onboardingRequired ? '/onboarding' : dashboard
    } catch {
      setError('Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  const inputGroupClass =
    'flex items-stretch rounded-lg border border-gray-200 bg-white transition-all focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20'
  const inputClass =
    'w-full rounded-l-lg bg-transparent px-4 py-2.5 text-sm text-gray-900 placeholder-gray-400 outline-none'
  const iconSlotClass =
    'flex items-center justify-center rounded-r-lg border-l border-gray-200 bg-gray-50 px-3 text-gray-500'

  return (
    <form onSubmit={handleSubmit} className="w-full space-y-4">
      {logoutSuccess && (
        <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-600">
          <CheckCircle2 size={16} />
          Logged out successfully
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          {error}
        </div>
      )}

      <div>
        <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-gray-700">
          Email Address
        </label>
        <div className={inputGroupClass}>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="you@bizotic.in"
            className={inputClass}
          />
          <span className={iconSlotClass}>
            <Mail size={16} />
          </span>
        </div>
      </div>

      <div>
        <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-gray-700">
          Password
        </label>
        <div className={inputGroupClass}>
          <input
            id="password"
            type={showPassword ? 'text' : 'password'}
            required
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Enter your password"
            className={inputClass}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className={`${iconSlotClass} cursor-pointer transition-colors hover:text-gray-700`}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={rememberMe}
          onChange={e => setRememberMe(e.target.checked)}
          className="size-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500/30 cursor-pointer"
        />
        Remember Me
      </label>

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
      >
        {loading
          ? (locating && !coordsRef.current ? 'Getting location…' : 'Signing in…')
          : 'Sign In'}
      </button>

      <p className="pt-2 text-center text-sm text-gray-500">
        Unable to login?{' '}
        <a
          href="mailto:support@bizotic.in"
          className="font-medium text-blue-600 hover:text-blue-700 hover:underline"
        >
          Contact IT Support
        </a>
      </p>
    </form>
  )
}
