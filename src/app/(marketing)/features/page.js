import { Icon, SectionEyebrow, GradientCTA } from '@/components/marketing/ui'
import { MacbookFrame, PhoneFrame } from '@/components/marketing/DeviceFrames'
import Reveal from '@/components/marketing/motion/Reveal'
import SplitReveal from '@/components/marketing/motion/SplitReveal'
import { pageMetadata, breadcrumbJsonLd } from '@/lib/seo'
import JsonLd from '@/components/marketing/JsonLd'

export const metadata = pageMetadata({
  title: 'Features — Bizotic One',
  description:
    'GST filings, invoicing, client CRM, tasks, team & HR — everything an Indian practice runs on, in one app.',
  path: '/features',
})

const BLOCKS = [
  {
    title: 'GST filings & notices',
    body: 'Track GSTR-1, 3B and 9 statuses effortlessly. Fetch returns and notices straight from the GST portal, monitor filing status, and get real-time notice alerts.',
    image: '/marketing-gst.png',
    alt: 'GST filings overview inside Bizotic One',
  },
  {
    title: 'Invoicing & billing',
    body: 'Create professional multi-firm GST invoices, share as a PDF or public link, automate recurring billing, and track payments — all in one place.',
    image: '/marketing-billing.png',
    alt: 'Billing and invoicing workspace inside Bizotic One',
  },
  {
    title: 'Clients, deals & leads CRM',
    body: 'Centralize client records, manage sales pipelines with customizable stages, and track Digital Signature Certificate (DSC) expiry dates proactively.',
    image: '/marketing-clients.png',
    alt: 'Clients workspace inside Bizotic One',
  },
  {
    title: 'Team & HR',
    body: 'Manage attendance, leave requests, WFH status and daily reports — with role-based access permissions for secure team collaboration.',
    image: '/marketing-hr.png',
    alt: 'Attendance report inside Bizotic One',
  },
]

const SECONDARY = [
  { icon: 'chat', title: 'Team chat', body: 'Secure internal messaging beside the work.' },
  { icon: 'calendar', title: 'Calendar', body: 'Sync tasks and filing deadlines.' },
  { icon: 'bell', title: 'Email & WhatsApp reminders', body: 'Automated client follow-ups.' },
  { icon: 'chart', title: 'Reports & analytics', body: 'Practice and team performance insights.' },
]

export default function FeaturesPage() {
  return (
    <main className="overflow-hidden bg-char-950">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Features', path: '/features' },
        ])}
      />
      {/* ── Hero header ────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden px-4 pt-24 pb-28 text-center lg:pt-36 lg:pb-32">
        {/* Cinematic ambient mesh — blue/teal glow on charcoal */}
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute -right-[10%] -top-[10%] h-[560px] w-[560px] rounded-full bg-accent/15 blur-[140px]" />
          <div className="absolute -left-[12%] top-[24%] h-[440px] w-[440px] rounded-full bg-accent-2/12 blur-[120px]" />
          <div className="absolute inset-0 opacity-[0.04] [background-image:radial-gradient(#0c1a30_1px,transparent_1px)] [background-size:40px_40px]" />
        </div>

        {/* Giant ghost watermark */}
        <span className="watermark pointer-events-none absolute -top-6 right-0 hidden text-[16vw] font-display text-cream/[0.03] lg:block">
          Features
        </span>

        <div className="relative z-10 mx-auto max-w-3xl">
          <Reveal as="p">
            <SectionEyebrow>Features</SectionEyebrow>
          </Reveal>
          <SplitReveal
            as="h1"
            className="font-display mx-auto mt-6 max-w-3xl text-5xl font-medium leading-[0.95] tracking-tight text-cream lg:text-7xl"
          >
            Everything your firm runs on
          </SplitReveal>
          <Reveal delay={150} as="p" className="mx-auto mt-8 max-w-2xl text-lg leading-relaxed text-cream-muted lg:text-xl">
            A unified workspace built for Indian CA, CS, CMA and tax practices — manage clients, GST,
            billing and your team seamlessly.
          </Reveal>
        </div>
      </section>

      {/* ── Alternating feature blocks ─────────────────────────────────── */}
      <section className="mx-auto max-w-7xl space-y-28 px-4 py-8 sm:px-6 lg:px-8">
        {BLOCKS.map((b, i) => {
          const imageFirst = i % 2 === 1
          return (
            <div key={b.title} className="grid items-center gap-12 md:grid-cols-2">
              <div className={imageFirst ? 'order-1' : 'order-2 md:order-1'}>
                {imageFirst ? (
                  <FeatureImage src={b.image} alt={b.alt} />
                ) : (
                  <FeatureText title={b.title} body={b.body} />
                )}
              </div>
              <div className={imageFirst ? 'order-2' : 'order-1 md:order-2'}>
                {imageFirst ? (
                  <FeatureText title={b.title} body={b.body} />
                ) : (
                  <FeatureImage src={b.image} alt={b.alt} />
                )}
              </div>
            </div>
          )
        })}
      </section>

      {/* ── Client portal — phone-frame teaser ─────────────────────────── */}
      <section className="relative overflow-hidden bg-char-900 py-28 lg:py-36">
        <span className="watermark pointer-events-none absolute -top-10 left-0 text-[18vw] font-display text-cream/[0.03]">
          Portal
        </span>
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 md:grid-cols-2">
            <div>
              <Reveal as="p">
                <SectionEyebrow>Client portal</SectionEyebrow>
              </Reveal>
              <SplitReveal
                as="h3"
                className="font-display mt-6 mb-6 text-3xl font-medium leading-[0.98] tracking-tight text-cream lg:text-5xl"
              >
                Client portal in your client&apos;s pocket
              </SplitReveal>
              <Reveal delay={150} as="p" className="max-w-xl text-lg leading-relaxed text-cream-muted">
                Clients sign in with a secure OTP to view invoices, download documents and track filing
                status — without you having to email a single PDF.
              </Reveal>
            </div>
            <Reveal delay={120} className="relative">
              <div className="pointer-events-none absolute -inset-6 -z-10 rounded-[2.5rem] bg-linear-to-tr from-accent/15 to-accent-2/15 blur-2xl" />
              <div className="mx-auto w-65 md:w-75">
                <PhoneFrame src="/marketing-portal-login.png" alt="Bizotic One client portal login screen" />
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── Secondary feature cards ────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-char-950 py-28 lg:py-36">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-20 text-center">
            <Reveal as="p">
              <SectionEyebrow>And more</SectionEyebrow>
            </Reveal>
            <SplitReveal
              as="h2"
              className="font-display mt-6 text-4xl font-medium leading-[0.95] tracking-tight text-cream lg:text-6xl"
            >
              The rest of your day, covered
            </SplitReveal>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {SECONDARY.map((c, i) => (
              <Reveal key={c.title} delay={i * 60}>
                <div className="group h-full overflow-hidden rounded-2xl border border-cream/12 bg-char-900 p-8 transition-all duration-300 hover:-translate-y-2 hover:border-accent/30 hover:bg-char-800">
                  <span className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl border border-accent/15 bg-accent/10 text-accent transition-colors group-hover:border-accent/40 group-hover:bg-accent/20">
                    <Icon name={c.icon} />
                  </span>
                  <h4 className="font-display mb-2 text-lg font-bold text-cream">{c.title}</h4>
                  <p className="text-sm leading-relaxed text-cream-muted">{c.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <GradientCTA
        title="Bring your practice into one place."
        subtitle="Centralize your processes and run your whole firm seamlessly."
        primary={{ href: '/signup', label: 'Start free trial' }}
        secondary={{ href: '/pricing', label: 'See pricing' }}
      />
    </main>
  )
}

function FeatureText({ title, body }) {
  return (
    <div>
      <Reveal as="p">
        <SectionEyebrow>Feature</SectionEyebrow>
      </Reveal>
      <SplitReveal
        as="h3"
        className="font-display mt-6 mb-6 text-3xl font-medium leading-[0.98] tracking-tight text-cream lg:text-4xl"
      >
        {title}
      </SplitReveal>
      <Reveal delay={150} as="p" className="max-w-xl text-lg leading-relaxed text-cream-muted">
        {body}
      </Reveal>
    </div>
  )
}

function FeatureImage({ src, alt }) {
  return (
    <Reveal delay={100} className="relative">
      <div className="pointer-events-none absolute -inset-4 -z-10 rounded-[2.5rem] bg-linear-to-tr from-accent/15 to-accent-2/15 blur-2xl lg:-inset-8" />
      <MacbookFrame src={src} alt={alt} />
    </Reveal>
  )
}
