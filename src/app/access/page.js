import Link from 'next/link'
import { Building2, Users, ChevronRight } from 'lucide-react'

export const metadata = {
  title: 'Sign in — Bizotic One',
  description: 'Choose how you sign in: staff workspace or client portal.',
}

// Sign-in chooser styled after the "choose your login" pattern, but forked by
// AUDIENCE (staff vs client) — Bizotic One is one unified product.
const CHOICES = [
  {
    href: '/login',
    title: 'Office',
    body: 'For your firm’s team — manage clients, GST filings, tasks, billing and your whole practice.',
    icon: Building2,
    header: 'bg-gradient-to-br from-orange-300 to-amber-400',
  },
  {
    href: '/portal/login',
    title: 'Client Portal',
    body: 'For your clients — view filings, deadlines, invoices, documents and respond to requests.',
    icon: Users,
    header: 'bg-gradient-to-br from-sky-400 to-blue-500',
  },
]

export default function AccessPage() {
  return (
    <main className="min-h-screen bg-white px-4 py-14">
      <div className="mx-auto max-w-4xl">
        {/* Header */}
        <div className="text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Bizotic One" className="mx-auto mb-6 h-12 w-auto" />
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Choose how to sign in
          </h1>
          <p className="mx-auto mt-4 max-w-md text-slate-500">
            Access the right workspace to manage your practice or serve your clients with ease.
          </p>
        </div>

        {/* Cards */}
        <div className="mx-auto mt-12 grid max-w-2xl gap-7 sm:grid-cols-2">
          {CHOICES.map((c) => {
            const Icon = c.icon
            return (
              <div
                key={c.href}
                className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-md transition-shadow hover:shadow-xl"
              >
                {/* Colourful illustration header */}
                <div className={`flex h-44 items-center justify-center ${c.header}`}>
                  <Icon size={64} className="text-white/95" strokeWidth={1.5} />
                </div>
                <div className="p-7 text-center">
                  <h2 className="text-xl font-bold text-slate-900">{c.title}</h2>
                  <p className="mt-3 min-h-14 text-sm leading-relaxed text-slate-500">{c.body}</p>
                  <Link
                    href={c.href}
                    className="mt-5 flex w-full items-center justify-center gap-1.5 rounded-full bg-blue-500 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-600"
                  >
                    Login <ChevronRight size={16} />
                  </Link>
                </div>
              </div>
            )
          })}
        </div>

        <p className="mt-10 text-center text-sm text-slate-500">
          New firm?{' '}
          <Link href="/signup" className="font-semibold text-indigo-600 hover:underline">Start a free trial</Link>
        </p>
      </div>
    </main>
  )
}
