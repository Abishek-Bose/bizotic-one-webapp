'use client'

import { useState } from 'react'
import Link from 'next/link'

export default function SignupPage() {
  const [form, setForm] = useState({ firmName: '', name: '', email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  const update = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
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

  return (
    <div className="min-h-screen bg-white">
      <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
        <div className="flex min-h-screen flex-col overflow-y-auto px-6 py-8 lg:px-16">
          <div className="mx-auto flex w-full max-w-md flex-1 flex-col">
            <div className="flex flex-1 flex-col justify-center">
              <div className="mb-8 text-center">
                <img src="/logo.png" alt="Bizotic" className="mx-auto h-16 w-auto" />
              </div>

              {done ? (
                <div className="rounded-lg border border-green-200 bg-green-50 p-6 text-center">
                  <h3 className="mb-2 text-xl font-semibold text-gray-900">Check your email</h3>
                  <p className="text-sm text-gray-600">
                    We&apos;ve sent a verification link to <strong>{form.email}</strong>.
                    Click it to activate your workspace, then sign in.
                  </p>
                  <Link href="/login" className="mt-4 inline-block text-sm font-medium text-gray-900 underline">
                    Go to sign in
                  </Link>
                </div>
              ) : (
                <>
                  <div className="mb-6">
                    <h3 className="mb-2 text-2xl font-semibold text-gray-900">Start your free trial</h3>
                    <p className="text-sm text-gray-500">
                      Create your firm&apos;s workspace. 14 days free, no card required.
                    </p>
                  </div>

                  {error && (
                    <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                      {error}
                    </div>
                  )}

                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label htmlFor="firmName" className="mb-1 block text-sm font-medium text-gray-700">Firm name</label>
                      <input id="firmName" type="text" required value={form.firmName} onChange={update('firmName')}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
                        placeholder="Acme & Co. Chartered Accountants" />
                    </div>
                    <div>
                      <label htmlFor="name" className="mb-1 block text-sm font-medium text-gray-700">Your name</label>
                      <input id="name" type="text" value={form.name} onChange={update('name')}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
                        placeholder="Your full name" />
                    </div>
                    <div>
                      <label htmlFor="email" className="mb-1 block text-sm font-medium text-gray-700">Work email</label>
                      <input id="email" type="email" required value={form.email} onChange={update('email')}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
                        placeholder="you@firm.com" />
                    </div>
                    <div>
                      <label htmlFor="password" className="mb-1 block text-sm font-medium text-gray-700">Password</label>
                      <input id="password" type="password" required minLength={8} value={form.password} onChange={update('password')}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
                        placeholder="At least 8 characters" />
                    </div>
                    <button type="submit" disabled={loading}
                      className="w-full rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-60">
                      {loading ? 'Creating workspace…' : 'Create workspace'}
                    </button>
                  </form>

                  <p className="mt-6 text-center text-sm text-gray-600">
                    Already have an account?{' '}
                    <Link href="/login" className="font-medium text-gray-900 underline">Sign in</Link>
                  </p>
                </>
              )}
            </div>
            <div className="pt-8 text-center">
              <p className="text-sm text-gray-700">Copyright &copy; {new Date().getFullYear()} - Bizotic Technologies</p>
            </div>
          </div>
        </div>
        <div className="hidden bg-gray-100 bg-cover bg-center lg:block" style={{ backgroundImage: 'url(/login_cover.png)' }} aria-hidden="true" />
      </div>
    </div>
  )
}
