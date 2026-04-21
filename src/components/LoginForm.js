'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { CheckCircle2, Eye, EyeOff } from 'lucide-react'

const DASHBOARD_MAP = {
  admin: '/admin/dashboard',
  'sub-admin': '/admin/dashboard',
  bdm: '/bdm/dashboard',
  team_leader: '/leader/dashboard',
  team_member: '/member/dashboard',
}

export default function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [logoutSuccess, setLogoutSuccess] = useState(false)

  useEffect(() => {
    if (searchParams.get('logout') === '1') {
      setLogoutSuccess(true)
      window.history.replaceState({}, '', '/login')
      const timer = setTimeout(() => setLogoutSuccess(false), 4000)
      return () => clearTimeout(timer)
    }
  }, [searchParams])

  // Try to get the user's coordinates; resolve with null on denial/timeout so
  // the login still proceeds (the server can still match by office IP).
  function tryGetCoords() {
    return new Promise(resolve => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        resolve(null)
        return
      }
      let settled = false
      const done = val => { if (!settled) { settled = true; resolve(val) } }
      navigator.geolocation.getCurrentPosition(
        pos => done({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => done(null),
        { timeout: 5000, maximumAge: 60000, enableHighAccuracy: false }
      )
      // Belt and braces — some browsers never fire the error callback.
      setTimeout(() => done(null), 6000)
    })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const coords = await tryGetCoords()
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
      window.location.href = dashboard
    } catch {
      setError('Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  const inputClass = 'w-full rounded-lg border border-[var(--card-border)] bg-[var(--background)] px-4 py-2.5 text-sm text-[var(--foreground)] placeholder-[var(--gray-500)] outline-none transition-all focus:border-[var(--primary)] focus:bg-[var(--card-bg)] focus:ring-2 focus:ring-[var(--primary)]/20'

  return (
    <form onSubmit={handleSubmit} className="w-full space-y-5">
      {logoutSuccess && (
        <div className="flex items-center gap-2 rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-600">
          <CheckCircle2 size={16} />
          Logged out successfully
        </div>
      )}
      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-600">
          {error}
        </div>
      )}

      <div>
        <label htmlFor="email" className="block text-sm font-medium text-[var(--gray-500)] mb-1.5">
          Email
        </label>
        <input
          id="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@bizotic.in"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="password" className="block text-sm font-medium text-[var(--gray-500)] mb-1.5">
          Password
        </label>
        <div className="relative">
          <input
            id="password"
            type={showPassword ? 'text' : 'password'}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            className={`${inputClass} pr-10`}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--gray-500)] hover:text-[var(--gray-500)] transition-colors cursor-pointer"
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        style={{ background: 'linear-gradient(135deg, #1e6091 0%, #3b82f6 50%, #1e6091 100%)' }}
      >
        {loading ? 'Signing in...' : 'Login'}
      </button>
    </form>
  )
}
