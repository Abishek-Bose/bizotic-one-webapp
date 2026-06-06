import { SectionEyebrow, GradientCTA } from '@/components/marketing/ui'
import Reveal from '@/components/marketing/motion/Reveal'
import SplitReveal from '@/components/marketing/motion/SplitReveal'
import { pageMetadata, breadcrumbJsonLd } from '@/lib/seo'
import JsonLd from '@/components/marketing/JsonLd'

export const metadata = pageMetadata({
  title: 'About — Bizotic One',
  description:
    'Bizotic One is building the unified workspace for Indian CA, CS, CMA and tax practices — GST, invoicing, CRM and team management behind a single login.',
  path: '/about',
})

export default function AboutPage() {
  return (
    <main className="overflow-hidden bg-char-950">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'About', path: '/about' },
        ])}
      />
      {/* ── Hero / story ───────────────────────────────────────────────── */}
      <section className="relative overflow-hidden pt-24 pb-28 lg:pt-36 lg:pb-44">
        {/* Cinematic ambient mesh — blue/teal glow on charcoal */}
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute -right-[10%] -top-[10%] h-[560px] w-[560px] rounded-full bg-accent/15 blur-[140px]" />
          <div className="absolute -left-[12%] top-[24%] h-[440px] w-[440px] rounded-full bg-accent-2/12 blur-[120px]" />
          <div className="absolute inset-0 opacity-[0.04] [background-image:radial-gradient(#0c1a30_1px,transparent_1px)] [background-size:40px_40px]" />
        </div>

        {/* Giant ghost watermark */}
        <span className="watermark pointer-events-none absolute -top-6 right-0 hidden text-[16vw] font-display text-cream/[0.03] lg:block">
          About
        </span>

        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Reveal as="p">
            <SectionEyebrow>About Bizotic</SectionEyebrow>
          </Reveal>

          <SplitReveal
            as="h1"
            className="font-display mt-6 max-w-3xl text-5xl font-medium leading-[0.95] tracking-tight text-cream lg:text-7xl"
          >
            Built for Indian accounting practices
          </SplitReveal>

          <Reveal delay={150} as="p" className="mt-8 max-w-2xl text-lg leading-relaxed text-cream-muted lg:text-xl">
            Bizotic is a unified workspace for CA, CS, CMA and tax firms. We bring GST compliance,
            invoicing, client management and team operations into a single, modern application — so
            firms stop stitching together spreadsheets, legacy desktop software and WhatsApp groups.
          </Reveal>

          <Reveal delay={250} as="p" className="mt-6 max-w-2xl text-base leading-relaxed text-cream-muted/80 lg:text-lg">
            Unlike point tools that solve one slice of the work, Bizotic is one login for the whole
            practice. It is India-native: GST portal integration, GST invoicing and compliance deadlines
            are built in, not bolted on.
          </Reveal>
        </div>
      </section>

      {/* ── Talk to us ─────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-char-900 py-28 lg:py-36">
        <span className="watermark pointer-events-none absolute -top-10 left-0 text-[18vw] font-display text-cream/[0.03]">
          Hello
        </span>

        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="relative overflow-hidden rounded-[2.5rem] border border-cream/12 bg-char-800 p-12 transition-all duration-300 hover:border-accent/30 md:p-16">
              <div className="pointer-events-none absolute inset-x-0 -top-px h-px w-full bg-linear-to-r from-transparent via-accent/40 to-transparent" />
              <Reveal as="p">
                <SectionEyebrow>Get in touch</SectionEyebrow>
              </Reveal>
              <h2 className="font-display mt-6 text-3xl font-bold text-cream lg:text-4xl">Talk to us</h2>
              <Reveal delay={120} as="p" className="mt-4 max-w-xl text-base leading-relaxed text-cream-muted">
                Want a walkthrough, or pricing for a larger team? We&apos;d love to help.
              </Reveal>
              <Reveal delay={200}>
                <a
                  href="mailto:support@bizoticone.in"
                  className="mt-8 inline-flex items-center gap-2 rounded-full border border-cream/25 bg-cream/5 px-6 py-3 text-sm font-bold text-cream backdrop-blur-sm transition-all hover:bg-cream/10 hover:scale-105 active:scale-95"
                >
                  support@bizoticone.in
                  <span aria-hidden>→</span>
                </a>
              </Reveal>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── Final CTA ──────────────────────────────────────────────────── */}
      <GradientCTA
        title="Bring your practice into one place."
        subtitle="Start your 14-day free trial today — set up your firm in minutes."
        primary={{ href: '/signup', label: 'Start free trial' }}
      />
    </main>
  )
}
