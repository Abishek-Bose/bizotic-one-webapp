'use client'

import { useState, useId } from 'react'
import { Headset, X, Send, Phone, Mail } from 'lucide-react'
import { useToast } from '@/components/Toast'
import Alert from '@/components/Alert'

// Topbar support button + contact-form modal. Lives in the header next to
// the FAQ / Chat icons. Submits { subject, message } to /api/support, which
// creates a SupportTicket row and emails the support inbox. The requester's
// identity is resolved server-side from the session — the client only sends
// the text. Admins triage tickets at /admin/support-tickets.
//
// Button styling mirrors the 38x38 topbar buttons in Header.js.

const btnStyle = {
  width: 38,
  height: 38,
  borderRadius: 5,
  border: '1px solid var(--border-color)',
  boxShadow: '0px 4px 4px 0px rgba(219,219,219,0.25)',
  color: 'var(--foreground)',
  background: 'transparent',
}

export default function SupportButton() {
  const [open, setOpen] = useState(false)
  const fieldId = useId()
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const toast = useToast()

  function close() {
    setOpen(false)
    setSubject('')
    setMessage('')
    setError('')
    setSubmitting(false)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!message.trim()) {
      setError('Please describe your issue')
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject: subject.trim(), message: message.trim() }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Failed to send request')
        return
      }
      toast.success('Support request sent — we’ll get back to you by email')
      close()
    } catch {
      setError('Network error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        title="Support"
        aria-label="Contact support"
        className="hidden sm:flex items-center justify-center transition-all"
        style={btnStyle}
        onMouseEnter={e => { e.currentTarget.style.background = 'var(--gray-100)'; e.currentTarget.style.borderColor = 'var(--gray-100)' }}
        onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'var(--border-color)' }}
      >
        <Headset size={18} className="text-emerald-600" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="card w-full max-w-md">
            <div className="flex items-center justify-between border-b border-[var(--card-border)] px-5 py-3">
              <h2 className="flex items-center gap-2 text-base font-bold text-[var(--foreground)]">
                <Headset size={16} className="text-emerald-600" />
                Contact Support
              </h2>
              <button
                onClick={close}
                className="rounded p-1 text-[var(--gray-500)] hover:bg-[var(--background)]"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-5">
              <p className="text-xs text-[var(--gray-500)]">
                Describe your issue or question — our team will get back to you by email.
              </p>

              {error && <Alert variant="danger">{error}</Alert>}

              <div>
                <label htmlFor={`${fieldId}-subject`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Subject</label>
                <input id={`${fieldId}-subject`}
                  value={subject}
                  onChange={e => setSubject(e.target.value)}
                  placeholder="Brief summary (optional)"
                  maxLength={150}
                  className="form-input w-full"
                />
              </div>

              <div>
                <label htmlFor={`${fieldId}-message`} className="mb-1 block text-xs font-medium text-[var(--gray-500)]">Message *</label>
                <textarea id={`${fieldId}-message`}
                  required
                  rows={5}
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  placeholder="Tell us what's going on…"
                  maxLength={4000}
                  className="form-input w-full"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-[var(--card-border)] pt-4">
                <button
                  type="button"
                  onClick={close}
                  className="rounded-lg bg-[var(--background)] px-4 py-2 text-sm font-medium text-[var(--gray-500)] hover:bg-[var(--gray-100)]"
                >
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn btn-primary disabled:opacity-50">
                  <Send size={14} />
                  {submitting ? 'Sending…' : 'Send Request'}
                </button>
              </div>
            </form>

            {/* Direct developer contact — for anything urgent or if email fails */}
            <div className="border-t border-[var(--card-border)] bg-[var(--background)] px-5 py-3">
              <p className="mb-2 text-xs font-medium text-[var(--gray-500)]">
                Or reach the developer directly:
              </p>
              <div className="flex flex-col gap-1.5">
                <a
                  href="tel:+919163311656"
                  className="flex items-center gap-2 text-sm text-[var(--foreground)] hover:text-[var(--primary)]"
                >
                  <Phone size={14} className="text-emerald-600" />
                  +91 91633 11656
                </a>
                <a
                  href="mailto:abishekbose@bizotictech.com"
                  className="flex items-center gap-2 text-sm text-[var(--foreground)] hover:text-[var(--primary)]"
                >
                  <Mail size={14} className="text-emerald-600" />
                  abishekbose@bizotictech.com
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
