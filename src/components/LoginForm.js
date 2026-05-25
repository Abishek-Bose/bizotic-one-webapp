'use client'

import { useState, useEffect } from 'react'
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

  const logoutSuccess = searchParams.get('logout') === '1'

  useEffect(() => {
    if (!logoutSuccess) return
    const timer = setTimeout(() => router.replace('/login', { scroll: false }), 4000)
    return () => clearTimeout(timer)
  }, [logoutSuccess, router])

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
        {loading ? 'Signing in...' : 'Sign In'}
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
