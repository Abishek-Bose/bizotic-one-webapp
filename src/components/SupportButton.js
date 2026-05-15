'use client'

import { useState } from 'react'
import { LifeBuoy, X, Phone, Mail } from 'lucide-react'
import { useToast } from '@/components/Toast'

const topbarBtnStyle = {
  width: 38,
  height: 38,
  borderRadius: 5,
  border: '1px solid var(--border-color)',
  boxShadow: '0px 4px 4px 0px rgba(219,219,219,0.25)',
  color: 'var(--foreground)',
  background: 'transparent',
}

export default function SupportButton() {
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)

  function close() {
    if (sending) return
    setOpen(false)
    setSubject('')
    setMessage('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!subject.trim() || !message.trim()) return
    setSending(true)
    try {
      const res = await fetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject: subject.trim(), message: message.trim() }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error || 'Failed to send support request')
        return
      }
      toast.success('Support request sent. Our team will get back to you soon.')
      setOpen(false)
      setSubject('')
      setMessage('')
    } catch {
      toast.error('Network error')
    } finally {
      setSending(false)
    }
  }

  const inputClass = 'w-full rounded-lg border border-[var(--card-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--foreground)] placeholder-[var(--gray-500)] outline-none focus:border-[var(--primary)]'

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        title="Support"
        aria-label="Support"
        className="hidden sm:flex items-center justify-center transition-all"
        style={topbarBtnStyle}
        onMouseEnter={e => { e.currentTarget.style.background = 'var(--gray-100)'; e.currentTarget.style.borderColor = 'var(--gray-100)' }}
        onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'var(--border-color)' }}
      >
        <LifeBuoy size={18} color="#10B981" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
          onClick={close}
        >
          <div
            className="relative w-full max-w-md rounded-xl border border-[var(--card-border)] bg-[var(--card-bg)] shadow-xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--card-border)] px-5 py-3.5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--foreground)]">
                <LifeBuoy size={16} color="#10B981" /> Contact Support
              </h3>
              <button
                onClick={close}
                className="rounded p-1 text-[var(--gray-500)] hover:text-[var(--foreground)]"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <p className="text-xs text-[var(--gray-500)]">
                Tell us what you need help with. We&apos;ll reply to the email on your account.
              </p>

              <div>
                <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                  Subject <span className="text-red-500">*</span>
                </label>
                <input
                  required
                  value={subject}
                  onChange={e => setSubject(e.target.value)}
                  placeholder="Briefly describe the issue"
                  maxLength={200}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                  Message <span className="text-red-500">*</span>
                </label>
                <textarea
                  required
                  rows={6}
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  placeholder="What happened? What were you trying to do?"
                  maxLength={5000}
                  className={inputClass}
                />
                <p className="mt-1 text-[11px] text-[var(--gray-500)]">{message.length}/5000</p>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--card-border)]">
                <button
                  type="button"
                  onClick={close}
                  disabled={sending}
                  className="rounded-lg bg-[var(--background)] px-4 py-2 text-sm font-medium text-[var(--gray-500)] hover:bg-[var(--gray-100)] disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sending || !subject.trim() || !message.trim()}
                  className="btn btn-primary disabled:opacity-50"
                >
                  {sending ? 'Sending…' : 'Send request'}
                </button>
              </div>
            </form>

            <div className="border-t border-[var(--card-border)] bg-[var(--background)] px-5 py-3 rounded-b-xl">
              <p className="text-[11px] uppercase tracking-wide text-[var(--gray-500)] mb-2">
                Need to reach the developer directly?
              </p>
              <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-4 text-sm">
                <a
                  href="tel:+919163311656"
                  className="inline-flex items-center gap-2 font-medium text-[var(--foreground)] hover:text-[var(--primary)]"
                >
                  <Phone size={14} className="text-emerald-600" />
                  +91-9163311656
                </a>
                <a
                  href="mailto:abishekbose@bizotictech.com"
                  className="inline-flex items-center gap-2 font-medium text-[var(--foreground)] hover:text-[var(--primary)] break-all"
                >
                  <Mail size={14} className="text-blue-600" />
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
