'use client'

import { useState } from 'react'
import Link from 'next/link'
import { CheckCircle2, Eye, EyeOff, Mail } from 'lucide-react'

// India-first country code list. Add more codes later if WhatsApp routing
// extends beyond these markets.
const COUNTRY_CODES = [
  { code: '+91', label: 'IN +91' },
  { code: '+1', label: 'US +1' },
  { code: '+44', label: 'GB +44' },
  { code: '+971', label: 'AE +971' },
  { code: '+65', label: 'SG +65' },
  { code: '+61', label: 'AU +61' },
  { code: '+1', label: 'CA +1' },
  { code: '+60', label: 'MY +60' },
  { code: '+64', label: 'NZ +64' },
  { code: '+977', label: 'NP +977' },
]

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
  'bg-(--gray-200)',
  'bg-(--danger)',
  'bg-(--warning)',
  'bg-(--info)',
  'bg-(--success)',
]

export default function SignupPage() {
  const [form, setForm] = useState({
    firmName: '',
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    countryCode: '+91',
    phoneNumber: '',
    acceptTerms: false,
  })
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  const update = (k) => (e) =>
    setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  const score = strengthScore(form.password)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match')
      return
    }
    if (!form.acceptTerms) {
      setError('You must accept the Terms & Conditions')
      return
    }

    setLoading(true)
    try {
      const phone = form.phoneNumber.trim()
        ? `${form.countryCode}${form.phoneNumber.replace(/\D/g, '')}`
        : ''
      const payload = {
        firmName: form.firmName,
        name: form.name,
        email: form.email,
        password: form.password,
        phone,
        acceptTerms: form.acceptTerms,
      }
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Signup failed')
      setDone(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const inputClass =
    'w-full rounded-lg border border-(--card-border) bg-(--card-bg) px-3 py-2 text-sm text-foreground placeholder-(--gray-500) outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-[rgba(var(--primary-rgb),0.15)]'

  return (
    <div className="min-h-screen bg-background">
      <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
        <div className="flex min-h-screen flex-col overflow-y-auto px-6 py-8 lg:px-16">
          <div className="mx-auto flex w-full max-w-md flex-1 flex-col">
            <div className="flex flex-1 flex-col justify-center">
              <div className="mb-8 text-center">
                <img src="/logo.png" alt="Bizotic" className="mx-auto h-16 w-auto" />
              </div>

              {done ? (
                <div className="rounded-lg border border-(--success) bg-(--success-light) p-6 text-center">
                  <CheckCircle2 className="mx-auto mb-3 text-(--success)" size={28} />
                  <h3 className="mb-2 text-xl font-semibold text-foreground">
                    Check your email
                  </h3>
                  <p className="text-sm text-(--body-color)">
                    We&apos;ve sent a verification link to{' '}
                    <strong className="text-foreground">{form.email}</strong>. Click it to
                    activate your workspace, then sign in.
                  </p>
                  <Link
                    href="/login"
                    className="mt-4 inline-block text-sm font-medium text-primary underline"
                  >
                    Go to sign in
                  </Link>
                </div>
              ) : (
                <>
                  <div className="mb-6">
                    <h3 className="mb-2 text-2xl font-semibold text-foreground">
                      Start your free trial
                    </h3>
                    <p className="text-sm text-(--body-color)">
                      Create your firm&apos;s workspace. 14 days free, no card required.
                    </p>
                  </div>

                  {error && (
                    <div className="mb-4 rounded-md border border-(--danger) bg-(--danger-light) px-3 py-2 text-sm text-(--danger)">
                      {error}
                    </div>
                  )}

                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label htmlFor="firmName" className="mb-1 block text-sm font-medium text-foreground">
                        Firm name
                      </label>
                      <input
                        id="firmName"
                        type="text"
                        required
                        value={form.firmName}
                        onChange={update('firmName')}
                        className={inputClass}
                        placeholder="Acme & Co. Chartered Accountants"
                      />
                    </div>

                    <div>
                      <label htmlFor="name" className="mb-1 block text-sm font-medium text-foreground">
                        Your name
                      </label>
                      <input
                        id="name"
                        type="text"
                        value={form.name}
                        onChange={update('name')}
                        className={inputClass}
                        placeholder="Your full name"
                      />
                    </div>

                    <div>
                      <label htmlFor="email" className="mb-1 block text-sm font-medium text-foreground">
                        Work email
                      </label>
                      <div className="flex items-stretch rounded-lg border border-(--card-border) bg-(--card-bg) transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-[rgba(var(--primary-rgb),0.15)]">
                        <input
                          id="email"
                          type="email"
                          required
                          value={form.email}
                          onChange={update('email')}
                          className="w-full bg-transparent px-3 py-2 text-sm text-foreground placeholder-(--gray-500) outline-none"
                          placeholder="you@firm.com"
                        />
                        <span className="flex items-center justify-center border-l border-(--card-border) bg-(--light-300) px-3 text-(--gray-500)">
                          <Mail size={16} />
                        </span>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="phoneNumber" className="mb-1 block text-sm font-medium text-foreground">
                        Phone <span className="text-(--gray-500)">(optional)</span>
                      </label>
                      <div className="flex items-stretch gap-2">
                        <select
                          aria-label="Country code"
                          value={form.countryCode}
                          onChange={update('countryCode')}
                          className="w-28 cursor-pointer rounded-lg border border-(--card-border) bg-(--card-bg) px-2 py-2 text-sm text-foreground outline-none focus:border-primary"
                        >
                          {COUNTRY_CODES.map((c) => (
                            <option key={c.label} value={c.code}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                        <input
                          id="phoneNumber"
                          type="tel"
                          inputMode="numeric"
                          value={form.phoneNumber}
                          onChange={update('phoneNumber')}
                          className={inputClass}
                          placeholder="98765 43210"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="password" className="mb-1 block text-sm font-medium text-foreground">
                        Password
                      </label>
                      <div className="flex items-stretch rounded-lg border border-(--card-border) bg-(--card-bg) transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-[rgba(var(--primary-rgb),0.15)]">
                        <input
                          id="password"
                          type={showPw ? 'text' : 'password'}
                          required
                          minLength={8}
                          value={form.password}
                          onChange={update('password')}
                          className="w-full bg-transparent px-3 py-2 text-sm text-foreground placeholder-(--gray-500) outline-none"
                          placeholder="At least 8 characters"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPw((v) => !v)}
                          aria-label={showPw ? 'Hide password' : 'Show password'}
                          className="flex cursor-pointer items-center justify-center border-l border-(--card-border) bg-(--light-300) px-3 text-(--gray-500) transition-colors hover:text-foreground"
                        >
                          {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                      {form.password && (
                        <div className="mt-2 flex items-center gap-2">
                          <div className="flex h-1.5 flex-1 gap-1">
                            {[1, 2, 3, 4].map((i) => (
                              <span
                                key={i}
                                className={`flex-1 rounded ${i <= score ? STRENGTH_COLOR[score] : 'bg-(--gray-200)'}`}
                              />
                            ))}
                          </div>
                          <span className="text-xs text-(--gray-500)">{STRENGTH_LABEL[score]}</span>
                        </div>
                      )}
                    </div>

                    <div>
                      <label htmlFor="confirmPassword" className="mb-1 block text-sm font-medium text-foreground">
                        Confirm password
                      </label>
                      <input
                        id="confirmPassword"
                        type={showPw ? 'text' : 'password'}
                        required
                        minLength={8}
                        value={form.confirmPassword}
                        onChange={update('confirmPassword')}
                        className={inputClass}
                        placeholder="Type it again"
                      />
                    </div>

                    <label className="flex cursor-pointer select-none items-start gap-2 text-sm text-(--body-color)">
                      <input
                        type="checkbox"
                        required
                        checked={form.acceptTerms}
                        onChange={update('acceptTerms')}
                        className="mt-0.5 size-4 cursor-pointer rounded border-(--card-border) text-primary focus:ring-[rgba(var(--primary-rgb),0.3)]"
                      />
                      <span>
                        I agree to the{' '}
                        <Link href="/terms" target="_blank" className="font-medium text-primary underline">
                          Terms &amp; Conditions
                        </Link>{' '}
                        and{' '}
                        <Link href="/privacy" target="_blank" className="font-medium text-primary underline">
                          Privacy Policy
                        </Link>
                        .
                      </span>
                    </label>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full cursor-pointer rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {loading ? 'Creating workspace…' : 'Create workspace'}
                    </button>
                  </form>

                  <p className="mt-6 text-center text-sm text-(--body-color)">
                    Already have an account?{' '}
                    <Link href="/login" className="font-medium text-primary underline">
                      Sign in
                    </Link>
                  </p>
                </>
              )}
            </div>
            <div className="pt-8 text-center">
              <p className="text-sm text-(--body-color)">
                Copyright &copy; {new Date().getFullYear()} - Bizotic Technologies
              </p>
            </div>
          </div>
        </div>
        <div
          className="hidden bg-(--light-300) bg-cover bg-center lg:block"
          style={{ backgroundImage: 'url(/login_cover.png)' }}
          aria-hidden="true"
        />
      </div>
    </div>
  )
}
