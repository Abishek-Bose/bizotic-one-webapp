'use client'

import { useState } from 'react'
import Link from 'next/link'
import { CheckCircle2, Mail } from 'lucide-react'

export const dynamic = 'force-static'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    try {
      // The API always returns 200 with { success: true } so we don't need
      // to branch on the response — just flip into the "check your inbox"
      // state regardless of whether the email matched a user.
      await fetch('/api/auth/password-reset/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
    } catch {
      // Network errors fall through to the same UI for the same reason.
    } finally {
      setLoading(false)
      setSubmitted(true)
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

              {submitted ? (
                <div className="rounded-lg border border-green-200 bg-green-50 p-6 text-center">
                  <CheckCircle2 className="mx-auto mb-3 text-green-600" size={28} />
                  <h3 className="mb-2 text-xl font-semibold text-gray-900">Check your inbox</h3>
                  <p className="text-sm text-gray-600">
                    If an account exists for <strong>{email}</strong>, we&apos;ve sent a password reset link.
                    It expires in 60 minutes.
                  </p>
                  <Link
                    href="/login"
                    className="mt-4 inline-block text-sm font-medium text-blue-600 hover:underline"
                  >
                    Back to sign in
                  </Link>
                </div>
              ) : (
                <>
                  <div className="mb-6">
                    <h3 className="mb-2 text-2xl font-semibold text-gray-900">Forgot your password?</h3>
                    <p className="text-sm text-gray-500">
                      Enter your work email and we&apos;ll send you a link to choose a new one.
                    </p>
                  </div>

                  <form onSubmit={handleSubmit} className="w-full space-y-4">
                    <div>
                      <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-gray-700">
                        Email Address
                      </label>
                      <div className="flex items-stretch rounded-lg border border-gray-200 bg-white transition-all focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20">
                        <input
                          id="email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@bizotic.in"
                          className="w-full rounded-l-lg bg-transparent px-4 py-2.5 text-sm text-gray-900 placeholder-gray-400 outline-none"
                        />
                        <span className="flex items-center justify-center rounded-r-lg border-l border-gray-200 bg-gray-50 px-3 text-gray-500">
                          <Mail size={16} />
                        </span>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full cursor-pointer rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {loading ? 'Sending…' : 'Send reset link'}
                    </button>
                  </form>

                  <p className="pt-6 text-center text-sm text-gray-500">
                    Remembered it?{' '}
                    <Link href="/login" className="font-medium text-blue-600 hover:text-blue-700 hover:underline">
                      Back to sign in
                    </Link>
                  </p>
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
