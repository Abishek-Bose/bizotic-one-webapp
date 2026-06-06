'use client'

// Marketing top nav. Transparent while pinned at the very top (so it floats
// over the full-bleed hero video, reference-style), then fades to a frosted
// white bar once the page scrolls. Lenis runs in root mode, so it drives the
// native document scroll and a plain window scroll listener stays in sync.

import Link from 'next/link'
import Image from 'next/image'
import { useEffect, useState } from 'react'

const NAV = [
  { href: '/features', label: 'Product' },
  { href: '/solutions', label: 'Solutions' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/security', label: 'Security' },
  { href: '/blog', label: 'Blog' },
  { href: '/about', label: 'Company' },
]

export default function MarketingNav() {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll() // honour an initial deep-link scroll position
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={`sticky top-0 z-50 transition-colors duration-300 ${
        scrolled
          ? 'border-b border-cream/12 bg-char-950/80 backdrop-blur-md'
          : 'border-b border-transparent bg-transparent'
      }`}
    >
      <nav className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" aria-label="Bizotic One home">
          <Image src="/logo.png" alt="Bizotic One" width={868} height={196} priority className="h-10 w-auto" />
        </Link>
        <div className="hidden items-center gap-8 md:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="text-sm font-medium text-cream-muted transition-colors hover:text-accent"
            >
              {n.label}
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-4">
          <Link href="/access" className="text-sm font-medium text-cream-muted transition-colors hover:text-accent">
            Sign in
          </Link>
          <Link
            href="/signup"
            className="rounded-full bg-linear-to-r from-accent to-accent-2 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-black/40 transition-all hover:shadow-xl"
          >
            Start free trial
          </Link>
        </div>
      </nav>
    </header>
  )
}
