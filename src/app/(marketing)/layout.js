import Link from 'next/link'
import Image from 'next/image'
import { Sora, Inter, Bodoni_Moda, Space_Grotesk } from 'next/font/google'
import { BookDemoProvider, BookDemoButton } from '@/components/marketing/BookDemoModal'
import SmoothScroll from '@/components/marketing/motion/SmoothScroll'
import MarketingNav from '@/components/marketing/MarketingNav'
import JsonLd from '@/components/marketing/JsonLd'
import { pageMetadata, siteJsonLd, SITE_NAME, SITE_TAGLINE } from '@/lib/seo'

const sora = Sora({ subsets: ['latin'], variable: '--font-sora', display: 'swap' })
const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })
// Editorial display serif for cinematic headlines.
const display = Bodoni_Moda({ subsets: ['latin'], variable: '--font-display', display: 'swap' })
// Wide-tracked label font for eyebrows.
const label = Space_Grotesk({ subsets: ['latin'], variable: '--font-label', display: 'swap' })

// Home / marketing default metadata (canonical '/', Open Graph, Twitter).
// Child marketing pages override title/description/canonical via pageMetadata.
export const metadata = pageMetadata({
  title: `${SITE_NAME} — ${SITE_TAGLINE}`,
  path: '',
})

function Wordmark() {
  // The logo PNG already contains the "Bizotic One" wordmark and tagline —
  // no adjacent text span needed, otherwise the brand name reads twice.
  // The logo works as-is on the dark cinematic shell.
  return <Image src="/logo.png" alt="Bizotic One" width={868} height={196} className="h-10 w-auto" />
}

export default function MarketingLayout({ children }) {
  return (
    <div
      className={`${sora.variable} ${inter.variable} ${display.variable} ${label.variable} min-h-screen bg-char-950 text-cream antialiased`}
      style={{ fontFamily: 'var(--font-inter)' }}
    >
      {/* Organization + WebSite + SoftwareApplication structured data */}
      <JsonLd data={siteJsonLd()} />

      <MarketingNav />

      <BookDemoProvider>
        <SmoothScroll>
          {children}

          <Footer />
        </SmoothScroll>
      </BookDemoProvider>

      <div className="vignette" aria-hidden />
      <div className="grain" aria-hidden />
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
      { href: '/blog', label: 'Blog' },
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
    <footer className="relative overflow-hidden bg-char-900 py-24 text-cream-muted">
      <div className="absolute inset-0 opacity-[0.07] [background-image:radial-gradient(#0078F0_1px,transparent_1px)] [background-size:32px_32px]" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-12 md:grid-cols-6 lg:gap-16">
          <div className="col-span-2">
            <Wordmark />
            <p className="mt-6 max-w-xs text-sm leading-relaxed text-cream-muted/80">
              The unified workspace for Indian accounting &amp; tax practices — GST, invoicing, CRM,
              tasks and team, behind a single login.
            </p>
          </div>
          {FOOTER_COLS.map((col) => (
            <div key={col.title}>
              <h4 className="mb-5 font-semibold text-cream">{col.title}</h4>
              <ul className="space-y-3 text-sm">
                {col.links.map((l) => (
                  <li key={l.label}>
                    {l.demo ? (
                      <BookDemoButton className="transition-colors hover:text-accent">
                        {l.label}
                      </BookDemoButton>
                    ) : (
                      <Link href={l.href} className="transition-colors hover:text-accent">
                        {l.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-cream/12 pt-8 text-xs md:flex-row">
          <p>© {new Date().getFullYear()} Bizotic Technologies. All rights reserved.</p>
          <div className="flex gap-6">
            <Link href="/security" className="hover:text-accent">Privacy</Link>
            <Link href="/security" className="hover:text-accent">Terms</Link>
            <Link href="/security" className="hover:text-accent">Security</Link>
          </div>
          <p>Made in India 🇮🇳</p>
        </div>
        {/* Attribution required by the Freepik free license for the hero device
            mockup. Keep this credit unless the asset is replaced or a Freepik
            Premium license is used. */}
        <p className="mt-6 text-center text-[11px] text-cream-muted/50">
          Device mockup designed by{' '}
          <a href="https://www.freepik.com" rel="nofollow noopener" target="_blank" className="hover:text-accent">
            rawpixel.com / Freepik
          </a>
        </p>
      </div>
    </footer>
  )
}
