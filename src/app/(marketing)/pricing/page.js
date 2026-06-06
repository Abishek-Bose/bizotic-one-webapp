'use client'

import { useState } from 'react'
import Link from 'next/link'
import { MacbookFrame } from '@/components/marketing/DeviceFrames'
import { SectionEyebrow, GradientCTA } from '@/components/marketing/ui'
import Reveal from '@/components/marketing/motion/Reveal'
import SplitReveal from '@/components/marketing/motion/SplitReveal'
import JsonLd from '@/components/marketing/JsonLd'
import { faqJsonLd, softwareOfferJsonLd } from '@/lib/seo'

// Mirrors src/lib/plans.js PLAN_PRICING / PLAN_LIMITS (amounts in rupees here).
const PLANS = [
  { code: 'BASIC', label: 'Basic', monthly: 299, annual: 2999, users: '1 user', workboards: '3 workboards', credits: '100 GST credits' },
  { code: 'STANDARD', label: 'Standard', monthly: 599, annual: 5999, users: '5 users', workboards: '15 workboards', credits: '1,000 GST credits' },
  { code: 'BUSINESS', label: 'Business', monthly: 1199, annual: 11999, users: '15 users', workboards: '30 workboards', credits: '5,000 GST credits', recommended: true },
  { code: 'ENTERPRISE', label: 'Enterprise', custom: true, users: 'Unlimited users', workboards: 'Unlimited workboards', credits: 'Unlimited GST credits' },
]

const FEATURES = [
  'Unlimited clients & invoices',
  'GST filings, notices & taxpayer search',
  'Multi-firm GST invoicing & billing',
  'Tasks, deadlines & daily reports',
  'Attendance, leave & WFH',
  'Role-based access & team chat',
  'DSC management',
  'Email & WhatsApp reminders',
]

const FAQS = [
  {
    q: 'Is there a free trial?',
    a: 'Yes — every plan starts with a 14-day free trial. No credit card is required to begin, and you get access to every feature during the trial.',
  },
  {
    q: 'Do all plans include every feature?',
    a: 'Yes. Every Bizotic One plan includes the full feature set — GST filings, invoicing, client CRM, tasks, team and HR. Plans differ only by the number of seats, workboards and GST notice-fetch credits.',
  },
  {
    q: 'What are GST credits?',
    a: 'GST credits are consumed when Bizotic One fetches returns, notices and taxpayer details from the GST portal. Each plan includes a monthly allowance, and you can top up more anytime from inside the app.',
  },
  {
    q: 'Can I change my plan later?',
    a: 'Absolutely. You can upgrade or downgrade your plan at any time directly from the billing screen, and the change takes effect immediately.',
  },
  {
    q: 'Are the prices inclusive of GST?',
    a: 'Prices are shown exclusive of GST. Applicable GST (18%) is added at checkout, and a proper GST invoice is issued for your records.',
  },
  {
    q: 'Where is my data stored and is it secure?',
    a: 'Your data is hosted on AWS infrastructure within India, encrypted in transit and at rest, with role-based access control and audit logs. See our Security page for full details.',
  },
]

// Price-range structured data, derived from the real (non-custom) plans.
const PRICED_PLANS = PLANS.filter((p) => !p.custom)
const OFFER_LD = softwareOfferJsonLd({
  lowPrice: Math.min(...PRICED_PLANS.map((p) => p.monthly)),
  highPrice: Math.max(...PRICED_PLANS.map((p) => p.monthly)),
  offerCount: PLANS.length,
})

export default function PricingPage() {
  const [annual, setAnnual] = useState(true)

  return (
    <main className="overflow-hidden bg-char-950">
      <JsonLd data={OFFER_LD} />
      {/* ── Hero / pricing header ───────────────────────────────────────── */}
      <section className="relative overflow-hidden pt-24 pb-20 lg:pt-32 lg:pb-24">
        {/* Cinematic ambient mesh — blue/teal glow on charcoal */}
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute -right-[10%] -top-[10%] h-[560px] w-[560px] rounded-full bg-accent/15 blur-[140px]" />
          <div className="absolute -left-[12%] top-[24%] h-[440px] w-[440px] rounded-full bg-accent-2/12 blur-[120px]" />
          <div className="absolute inset-0 opacity-[0.04] [background-image:radial-gradient(#0c1a30_1px,transparent_1px)] [background-size:40px_40px]" />
        </div>
        <span className="watermark pointer-events-none absolute -top-6 right-0 hidden text-[16vw] font-display text-cream/[0.03] lg:block">Pricing</span>

        <div className="mx-auto max-w-6xl px-6 text-center">
          <Reveal as="p">
            <SectionEyebrow>Plans &amp; Pricing</SectionEyebrow>
          </Reveal>
          <SplitReveal as="h1" className="font-display mx-auto mt-6 max-w-3xl text-5xl font-medium leading-[0.95] tracking-tight text-cream lg:text-7xl">
            Simple pricing for every firm
          </SplitReveal>
          <Reveal delay={150} as="p" className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-cream-muted">
            Every plan includes every feature. You only scale up for more seats and GST credits.
          </Reveal>

          <Reveal delay={250}>
            <div className="mt-10 inline-flex items-center gap-1 rounded-full border border-cream/12 bg-cream/5 p-1 backdrop-blur-sm">
              <button onClick={() => setAnnual(false)}
                className={`rounded-full px-5 py-1.5 text-sm font-semibold transition-colors ${!annual ? 'bg-cream/10 text-cream shadow' : 'text-cream-muted hover:text-cream'}`}>
                Monthly
              </button>
              <button onClick={() => setAnnual(true)}
                className={`rounded-full px-5 py-1.5 text-sm font-semibold transition-colors ${annual ? 'bg-cream/10 text-cream shadow' : 'text-cream-muted hover:text-cream'}`}>
                Annual <span className="text-accent-2">·save ~17%</span>
              </button>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── Product preview ─────────────────────────────────────────────── */}
      <section className="relative pb-8">
        <div className="mx-auto max-w-4xl px-6">
          <Reveal>
            <div className="relative">
              <div className="absolute -inset-4 rounded-[2.5rem] bg-linear-to-tr from-accent/15 to-accent-2/15 blur-2xl lg:-inset-8" />
              <MacbookFrame
                src="/marketing-billing.png"
                alt="Plan management and billing inside Bizotic One"
              />
            </div>
          </Reveal>
          <Reveal delay={120} as="p" className="mt-6 text-center text-sm text-cream-muted/80">
            Switch plans, top up GST credits and manage invoices — right from inside the app.
          </Reveal>
        </div>
      </section>

      {/* ── Plan cards ──────────────────────────────────────────────────── */}
      <section className="relative py-16">
        <div className="mx-auto max-w-6xl px-6">
          <div className="grid gap-6 md:grid-cols-4">
            {PLANS.map((p, i) => (
              <Reveal key={p.code} delay={i * 60}>
                <div
                  className={`group relative h-full overflow-hidden rounded-3xl border p-6 transition-all duration-300 hover:-translate-y-2 ${p.recommended ? 'border-accent/40 bg-char-800 ring-1 ring-accent/30' : 'border-cream/12 bg-char-900 hover:border-accent/30 hover:bg-char-800'}`}>
                  <div className="pointer-events-none absolute inset-x-0 -top-px h-px w-full bg-linear-to-r from-transparent via-accent/40 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                  {p.recommended && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-linear-to-r from-accent to-accent-2 px-3 py-1 text-xs font-semibold text-white shadow-lg shadow-black/40">
                      Most popular
                    </span>
                  )}
                  <h3 className="font-display text-lg font-bold text-cream">{p.label}</h3>
                  <div className="mt-3 h-14">
                    {p.custom ? (
                      <span className="font-display text-2xl font-bold text-cream">Let&apos;s talk</span>
                    ) : (
                      <>
                        <span className="font-display text-3xl font-bold text-cream">₹{annual ? p.annual.toLocaleString('en-IN') : p.monthly.toLocaleString('en-IN')}</span>
                        <span className="text-sm text-cream-muted/80">/{annual ? 'year' : 'month'}</span>
                        <p className="text-xs text-cream-muted/80">+ GST</p>
                      </>
                    )}
                  </div>
                  <ul className="mt-4 space-y-2 text-sm text-cream-muted">
                    <li>{p.users}</li>
                    <li>{p.workboards}</li>
                    <li>{p.credits}</li>
                  </ul>
                  <Link href={p.custom ? '/about' : '/signup'}
                    className={`mt-6 block rounded-full px-4 py-2.5 text-center text-sm font-semibold transition-all hover:scale-[1.02] active:scale-95 ${p.recommended ? 'bg-linear-to-r from-accent to-accent-2 text-white shadow-xl shadow-black/40' : 'border border-cream/25 bg-cream/5 text-cream backdrop-blur-sm hover:bg-cream/10'}`}>
                    {p.custom ? 'Contact sales' : 'Start free trial'}
                  </Link>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Feature comparison ──────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-char-900 py-24">
        <span className="watermark pointer-events-none absolute -top-10 left-0 text-[18vw] font-display text-cream/[0.03]">Included</span>
        <div className="relative mx-auto max-w-6xl px-6">
          <div className="text-center">
            <Reveal as="p">
              <SectionEyebrow>What you get</SectionEyebrow>
            </Reveal>
            <SplitReveal as="h2" className="font-display mt-6 text-4xl font-medium leading-[0.95] tracking-tight text-cream lg:text-6xl">
              Every plan includes
            </SplitReveal>
          </div>

          <div className="mx-auto mt-12 grid max-w-3xl gap-3 sm:grid-cols-2">
            {FEATURES.map((f, i) => (
              <Reveal key={f} delay={i * 60}>
                <div className="flex items-center gap-3 rounded-2xl border border-cream/12 bg-char-800 px-4 py-3 text-sm text-cream-muted transition-colors hover:border-accent/30">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-accent/30 bg-accent/10 text-[10px] font-bold text-accent">✓</span>
                  {f}
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal delay={150} as="p" className="mt-8 text-center text-sm text-cream-muted/80">
            Plans differ only by seats, workboards and GST notice-fetch credits.
          </Reveal>
        </div>
      </section>

      {/* ── FAQ ─────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-char-950 py-24">
        <JsonLd data={faqJsonLd(FAQS)} />
        <div className="mx-auto max-w-3xl px-6">
          <div className="text-center">
            <Reveal as="p">
              <SectionEyebrow>FAQ</SectionEyebrow>
            </Reveal>
            <SplitReveal as="h2" className="font-display mt-6 text-4xl font-medium leading-[0.95] tracking-tight text-cream lg:text-5xl">
              Pricing questions, answered
            </SplitReveal>
          </div>

          <div className="mt-12 space-y-4">
            {FAQS.map((f, i) => (
              <Reveal key={f.q} delay={i * 50}>
                <details className="group rounded-2xl border border-cream/12 bg-char-900 px-6 py-5 transition-colors hover:border-accent/30 open:border-accent/30">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold text-cream marker:hidden">
                    {f.q}
                    <span className="shrink-0 text-accent transition-transform duration-300 group-open:rotate-45" aria-hidden>
                      +
                    </span>
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-cream-muted">{f.a}</p>
                </details>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA ───────────────────────────────────────────────────── */}
      <GradientCTA
        title="Start your 14-day free trial"
        subtitle="No card required. Every feature, every plan — upgrade only when you need more seats and GST credits."
        primary={{ href: '/signup', label: 'Start free trial' }}
        secondary={{ href: '/about', label: 'Contact sales' }}
      />
    </main>
  )
}
