import { Icon, SectionEyebrow, CheckList, GradientCTA } from '@/components/marketing/ui'
import Reveal from '@/components/marketing/motion/Reveal'
import SplitReveal from '@/components/marketing/motion/SplitReveal'
import { pageMetadata, breadcrumbJsonLd } from '@/lib/seo'
import JsonLd from '@/components/marketing/JsonLd'

export const metadata = pageMetadata({
  title: 'Solutions — Bizotic One',
  description:
    'Bizotic One for accounting & tax practices and for the businesses they serve — GST, invoicing, CRM and a client portal in one workspace.',
  path: '/solutions',
})

const SEGMENTS = [
  {
    icon: 'briefcase',
    eyebrow: 'For practices',
    title: 'CA, CS, CMA & tax firms',
    body: 'Run your whole firm from one place — clients, GST compliance, invoicing, tasks and your team.',
    points: ['Portal-connected GST filings & notices', 'Multi-firm GST invoicing & billing', 'Client CRM with DSC & deadline tracking', 'Attendance, leave & daily reports'],
  },
  {
    icon: 'users',
    eyebrow: 'For businesses',
    title: 'SMEs & startups',
    body: 'Stay on top of invoicing and collaborate with your accountant in real time through the client portal.',
    points: ['Simple invoicing & payment tracking', 'Real-time receivables visibility', 'Secure document sharing with your CA', 'GST-compliant records'],
  },
]

const INDUSTRIES = ['CA Firms', 'Tax Consultants', 'CS & CMA Practices', 'Accounting Outsourcing', 'SMEs & Startups', 'Retail & Trading']

export default function SolutionsPage() {
  return (
    <main className="bg-char-950 text-cream">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Solutions', path: '/solutions' },
        ])}
      />
      {/* ── HERO ── */}
      <section className="relative overflow-hidden px-4 pt-24 pb-28 text-center lg:pt-32 lg:pb-36">
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute -right-[10%] -top-[10%] h-[560px] w-[560px] rounded-full bg-accent/15 blur-[140px]" />
          <div className="absolute -left-[12%] top-[28%] h-[440px] w-[440px] rounded-full bg-accent-2/12 blur-[120px]" />
          <div className="absolute inset-0 opacity-[0.04] [background-image:radial-gradient(#0c1a30_1px,transparent_1px)] [background-size:40px_40px]" />
        </div>
        <span className="watermark pointer-events-none absolute -top-6 right-0 hidden text-[16vw] font-display text-cream/[0.03] lg:block">Both</span>

        <div className="relative z-10 mx-auto max-w-3xl">
          <Reveal as="p">
            <SectionEyebrow>Solutions</SectionEyebrow>
          </Reveal>
          <SplitReveal as="h1" className="font-display mx-auto mt-6 max-w-3xl text-5xl font-medium leading-[0.95] tracking-tight text-cream md:text-7xl">
            One platform, built for both sides of the work
          </SplitReveal>
          <Reveal delay={150} as="p" className="mx-auto mt-8 max-w-2xl text-lg leading-relaxed text-cream-muted">
            Whether you run a practice or a business, Bizotic One keeps compliance, billing and
            collaboration in a single workspace.
          </Reveal>
        </div>
      </section>

      {/* ── SEGMENTS ── */}
      <section className="mx-auto max-w-7xl space-y-12 px-4 pb-8 sm:px-6 lg:px-8">
        {SEGMENTS.map((s, i) => (
          <Reveal key={s.title} delay={i * 80}>
            <div className="group grid items-center gap-12 rounded-3xl border border-cream/12 bg-char-900 p-8 transition-all duration-300 hover:border-accent/30 hover:bg-char-800 md:grid-cols-2 md:p-12">
              <div>
                <span className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl border border-accent/15 bg-accent/10 text-accent transition-colors group-hover:border-accent/40 group-hover:bg-accent/20">
                  <Icon name={s.icon} />
                </span>
                <SectionEyebrow>{s.eyebrow}</SectionEyebrow>
                <h2 className="font-display mt-4 text-3xl font-bold text-cream">{s.title}</h2>
                <p className="mt-4 leading-relaxed text-cream-muted">{s.body}</p>
              </div>
              <CheckList items={s.points} />
            </div>
          </Reveal>
        ))}
      </section>

      {/* ── INDUSTRIES ── */}
      <section className="relative overflow-hidden px-4 py-28 text-center sm:px-6 lg:px-8">
        <span className="watermark pointer-events-none absolute -top-8 left-0 text-[18vw] font-display text-cream/[0.03]">Who</span>
        <div className="relative z-10 mx-auto max-w-7xl">
          <SplitReveal as="h3" className="font-display mb-10 text-4xl font-medium leading-[0.95] tracking-tight text-cream lg:text-5xl">
            Industries we cover
          </SplitReveal>
          <div className="flex flex-wrap justify-center gap-3">
            {INDUSTRIES.map((industry, i) => (
              <Reveal key={industry} delay={i * 60}>
                <span className="inline-flex rounded-full border border-cream/12 bg-cream/5 px-5 py-2 text-sm font-medium text-cream-muted backdrop-blur-sm transition-colors hover:border-accent/30 hover:text-cream">
                  {industry}
                </span>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <GradientCTA
        title="See Bizotic One for your firm"
        subtitle="Book a quick walkthrough or start your free trial today."
        primary={{ demo: true, label: 'Book a demo' }}
        secondary={{ href: '/signup', label: 'Start free trial' }}
      />
    </main>
  )
}
