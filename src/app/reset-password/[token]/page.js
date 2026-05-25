'use client'

import { useEffect, useState, use } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { CheckCircle2, Eye, EyeOff } from 'lucide-react'

function strengthScore(password) {
  if (!password) return 0
  let score = 0
  if (password.length >= 8) score++
  if (password.length >= 12) score++
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score++
  return score
}

const STRENGTH_LABEL = ['Too short', 'Weak', 'Fair', 'Good', 'Strong']
const STRENGTH_COLOR = [
  'bg-gray-200',
  'bg-red-500',
  'bg-yellow-500',
  'bg-blue-500',
  'bg-green-500',
]

export default function ResetPasswordPage({ params }) {
  const router = useRouter()
  // Next 16 / React 19: route params arrive as a Promise. `use()` unwraps it
  // synchronously so the rest of the component reads `token` like a normal value.
  const { token } = use(params)

  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [tokenValid, setTokenValid] = useState(null) // null = checking, true/false = checked

  useEffect(() => {
    let cancelled = false
    fetch(`/api/auth/password-reset/${token}`)
      .then((r) => r.json())
      .then((data) => { if (!cancelled) setTokenValid(!!data.valid) })
      .catch(() => { if (!cancelled) setTokenValid(false) })
    return () => { cancelled = true }
  }, [token])

  const score = strengthScore(password)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (password.length < 8) {
      setError('Password must be at least 8 characters')
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match')
      return
    }
    setLoading(true)
    try {
      const res = await fetch(`/api/auth/password-reset/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || 'Could not reset password')
        setLoading(false)
        return
      }
      setDone(true)
      // Auto-redirect to login after a short pause so the success state is visible.
      setTimeout(() => router.replace('/login?reset=1'), 1800)
    } catch {
      setError('Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
        <div className="flex min-h-screen flex-col overflow-y-auto px-6 py-8 lg:px-16">
          <div className="mx-auto flex w-full max-w-md flex-1 flex-col">
            <div className="flex flex-1 flex-col justify-center">
              <div className="mb-8 text-center">
                <img src="/logo.png" alt="Bizotic Technologies" className="mx-auto h-16 w-auto" />
              </div>

              {tokenValid === null && (
                <p className="text-center text-sm text-gray-500">Checking link…</p>
              )}

              {tokenValid === false && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-center">
                  <h3 className="mb-2 text-xl font-semibold text-gray-900">Link expired</h3>
                  <p className="text-sm text-gray-600">
                    This password reset link is invalid or has already been used.
                  </p>
                  <Link
                    href="/forgot-password"
                    className="mt-4 inline-block text-sm font-medium text-blue-600 hover:underline"
                  >
                    Request a new link
                  </Link>
                </div>
              )}

              {tokenValid === true && done && (
                <div className="rounded-lg border border-green-200 bg-green-50 p-6 text-center">
                  <CheckCircle2 className="mx-auto mb-3 text-green-600" size={28} />
                  <h3 className="mb-2 text-xl font-semibold text-gray-900">Password updated</h3>
                  <p className="text-sm text-gray-600">Redirecting you to sign in…</p>
                </div>
              )}

              {tokenValid === true && !done && (
                <>
                  <div className="mb-6">
                    <h3 className="mb-2 text-2xl font-semibold text-gray-900">Choose a new password</h3>
                    <p className="text-sm text-gray-500">
                      Pick something at least 8 characters long.
                    </p>
                  </div>

                  {error && (
                    <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                      {error}
                    </div>
                  )}

                  <form onSubmit={handleSubmit} className="w-full space-y-4">
                    <div>
                      <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-gray-700">
                        New password
                      </label>
                      <div className="flex items-stretch rounded-lg border border-gray-200 bg-white transition-all focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20">
                        <input
                          id="password"
                          type={showPw ? 'text' : 'password'}
                          required
                          minLength={8}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="At least 8 characters"
                          className="w-full rounded-l-lg bg-transparent px-4 py-2.5 text-sm text-gray-900 placeholder-gray-400 outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPw((v) => !v)}
                          aria-label={showPw ? 'Hide password' : 'Show password'}
                          className="flex cursor-pointer items-center justify-center rounded-r-lg border-l border-gray-200 bg-gray-50 px-3 text-gray-500 transition-colors hover:text-gray-700"
                        >
                          {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                      {password && (
                        <div className="mt-2 flex items-center gap-2">
                          <div className="flex h-1.5 flex-1 gap-1">
                            {[1, 2, 3, 4].map((i) => (
                              <span
                                key={i}
                                className={`flex-1 rounded ${i <= score ? STRENGTH_COLOR[score] : 'bg-gray-200'}`}
                              />
                            ))}
                          </div>
                          <span className="text-xs text-gray-500">{STRENGTH_LABEL[score]}</span>
                        </div>
                      )}
                    </div>

                    <div>
                      <label htmlFor="confirm" className="mb-1.5 block text-sm font-medium text-gray-700">
                        Confirm password
                      </label>
                      <div className="flex items-stretch rounded-lg border border-gray-200 bg-white transition-all focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20">
                        <input
                          id="confirm"
                          type={showPw ? 'text' : 'password'}
                          required
                          minLength={8}
                          value={confirm}
                          onChange={(e) => setConfirm(e.target.value)}
                          placeholder="Type it again"
                          className="w-full rounded-lg bg-transparent px-4 py-2.5 text-sm text-gray-900 placeholder-gray-400 outline-none"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full cursor-pointer rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {loading ? 'Updating…' : 'Update password'}
                    </button>
                  </form>
                </>
              )}
            </div>

            <div className="pt-8 text-center">
              <p className="text-sm text-gray-700">
                Copyright &copy; {new Date().getFullYear()} - Bizotic Technologies
              </p>
            </div>
          </div>
        </div>

        <div
          className="hidden bg-gray-100 bg-cover bg-center lg:block"
          style={{ backgroundImage: 'url(/login_cover.png)' }}
          aria-hidden="true"
        />
      </div>
    </div>
  )
}
