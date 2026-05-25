import Link from 'next/link'
import { Sora, Inter } from 'next/font/google'
import { BookDemoProvider, BookDemoButton } from '@/components/marketing/BookDemoModal'

const sora = Sora({ subsets: ['latin'], variable: '--font-sora', display: 'swap' })
const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })

export const metadata = {
  title: 'Bizotic One — Run your entire practice in one workspace',
  description:
    'Bizotic One is the unified workspace for CA, CS, CMA and tax firms — GST filings, invoicing, client CRM, tasks and team management in a single app.',
}

const NAV = [
  { href: '/features', label: 'Product' },
  { href: '/solutions', label: 'Solutions' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/security', label: 'Security' },
  { href: '/about', label: 'Company' },
]

function Wordmark({ dark = false }) {
  // The logo PNG already contains the "Bizotic One" wordmark and tagline —
  // no adjacent text span needed, otherwise the brand name reads twice.
  return (
    <img
      src="/logo.png"
      alt="Bizotic One"
      className={`h-10 w-auto ${dark ? 'brightness-0 invert' : ''}`}
    />
  )
}

export default function MarketingLayout({ children }) {
  return (
    <div
      className={`${sora.variable} ${inter.variable} min-h-screen bg-white text-slate-900 antialiased`}
      style={{ fontFamily: 'var(--font-inter)' }}
    >
      <header className="sticky top-0 z-50 border-b border-slate-100 bg-white/80 backdrop-blur-md">
        <nav className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" aria-label="Bizotic One home">
            <Wordmark />
          </Link>
          <div className="hidden items-center gap-8 md:flex">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className="text-sm font-medium text-slate-600 transition-colors hover:text-indigo-600"
              >
                {n.label}
              </Link>
            ))}
          </div>
          <div className="flex items-center gap-4">
            <Link href="/access" className="text-sm font-medium text-slate-600 hover:text-indigo-600">
              Sign in
            </Link>
            <Link
              href="/signup"
              className="rounded-full bg-linear-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition-all hover:shadow-xl"
            >
              Start free trial
            </Link>
          </div>
        </nav>
      </header>

      <BookDemoProvider>
        {children}

        <Footer />
      </BookDemoProvider>
    </div>
  )
}

const FOOTER_COLS = [
  {
    title: 'Product',
    links: [
      { href: '/features', label: 'Features' },
      { href: '/pricing', label: 'Pricing' },
      { href: '/security', label: 'Security' },
    ],
  },
  {
    title: 'Solutions',
    links: [
      { href: '/solutions', label: 'For practices' },
      { href: '/solutions', label: 'For businesses' },
      { href: '/solutions', label: 'Industries' },
    ],
  },
  {
    title: 'Company',
    links: [
      { href: '/about', label: 'About' },
      { href: '/contact', label: 'Contact' },
      { href: '/access', label: 'Sign in' },
    ],
  },
  {
    title: 'Get started',
    links: [
      { href: '/signup', label: 'Start free trial' },
      { demo: true, label: 'Book a demo' },
    ],
  },
]

function Footer() {
  return (
    <footer className="relative overflow-hidden bg-slate-950 py-24 text-slate-400">
      <div className="absolute inset-0 opacity-10 [background-image:radial-gradient(#3538CD_1px,transparent_1px)] [background-size:32px_32px]" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-12 md:grid-cols-6 lg:gap-16">
          <div className="col-span-2">
            <Wordmark dark />
            <p className="mt-6 max-w-xs text-sm leading-relaxed text-slate-500">
              The unified workspace for Indian accounting &amp; tax practices — GST, invoicing, CRM,
              tasks and team, behind a single login.
            </p>
          </div>
          {FOOTER_COLS.map((col) => (
            <div key={col.title}>
              <h4 className="mb-5 font-semibold text-white">{col.title}</h4>
              <ul className="space-y-3 text-sm">
                {col.links.map((l) => (
                  <li key={l.label}>
                    {l.demo ? (
                      <BookDemoButton className="transition-colors hover:text-white">
                        {l.label}
                      </BookDemoButton>
                    ) : (
                      <Link href={l.href} className="transition-colors hover:text-white">
                        {l.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-8 text-xs md:flex-row">
          <p>© {new Date().getFullYear()} Bizotic Technologies. All rights reserved.</p>
          <div className="flex gap-6">
            <Link href="/security" className="hover:text-white">Privacy</Link>
            <Link href="/security" className="hover:text-white">Terms</Link>
            <Link href="/security" className="hover:text-white">Security</Link>
          </div>
          <p>Made in India 🇮🇳</p>
        </div>
      </div>
    </footer>
  )
}
