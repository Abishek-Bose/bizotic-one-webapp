import { SectionEyebrow, GradientCTA, Icon } from '@/components/marketing/ui'
import Reveal from '@/components/marketing/motion/Reveal'
import SplitReveal from '@/components/marketing/motion/SplitReveal'
import JsonLd from '@/components/marketing/JsonLd'
import { breadcrumbJsonLd } from '@/lib/seo'

export const metadata = {
  title: 'Bizotic One vs WebLedger — an honest comparison',
  description:
    'How Bizotic One compares to WebLedger for Indian CA, CS and tax practices — unified workspace, client portal, billing flexibility and a self-serve free trial.',
  alternates: { canonical: '/compare/webledger' },
}

// Factual, non-disparaging: what Bizotic One offers. We describe our own
// product positively and avoid asserting unverified claims about others.
const ROWS = [
  { feature: 'Practice management (clients, tasks, deadlines)', us: 'Yes' },
  { feature: 'GST filings, returns & notices (portal-connected)', us: 'Yes' },
  { feature: 'Multi-firm GST invoicing & billing', us: 'Yes' },
  { feature: 'One unified app & single login', us: 'Yes' },
  { feature: 'Client portal under your firm’s brand', us: 'Yes' },
  { feature: 'Monthly and annual billing', us: 'Both' },
  { feature: 'Self-serve free trial (no card)', us: '14 days' },
  { feature: 'Tally import for migration', us: 'Yes' },
]

export default function ComparePage() {
  return (
    <main className="bg-char-950 text-cream">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Compare', path: '/compare/webledger' },
          { name: 'vs WebLedger', path: '/compare/webledger' },
        ])}
      />
      <section className="relative overflow-hidden px-4 pt-24 pb-20 text-center sm:px-6 lg:px-8 lg:pt-36 lg:pb-28">
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute -right-[10%] -top-[10%] h-[560px] w-[560px] rounded-full bg-accent/15 blur-[140px]" />
          <div className="absolute -left-[12%] top-[24%] h-[440px] w-[440px] rounded-full bg-accent-2/12 blur-[120px]" />
          <div className="absolute inset-0 opacity-[0.04] [background-image:radial-gradient(#0c1a30_1px,transparent_1px)] [background-size:40px_40px]" />
        </div>
        <span className="watermark pointer-events-none absolute -top-6 right-0 hidden text-[16vw] font-display text-cream/[0.03] lg:block">
          vs
        </span>
        <Reveal as="p">
          <SectionEyebrow>Comparison</SectionEyebrow>
        </Reveal>
        <SplitReveal
          as="h1"
          className="font-display mx-auto mt-6 max-w-4xl text-5xl font-medium leading-[0.95] tracking-tight text-cream md:text-7xl"
        >
          Bizotic One vs WebLedger
        </SplitReveal>
        <Reveal delay={150} as="p" className="mx-auto mt-8 max-w-2xl text-lg leading-relaxed text-cream-muted">
          Both serve Indian accounting and tax practices. Here&apos;s what Bizotic One offers — so you can
          decide what fits your firm. Comparing two products? We recommend trialing each.
        </Reveal>
      </section>

      <section className="relative mx-auto max-w-3xl px-4 pb-28 sm:px-6 lg:px-8">
        <Reveal>
          <div className="overflow-hidden rounded-3xl border border-cream/12 bg-char-900 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.6)]">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-cream/12 bg-char-800 text-left text-cream-muted">
                  <th className="px-5 py-4 font-label text-xs font-medium uppercase tracking-[0.2em]">Capability</th>
                  <th className="px-5 py-4 font-label text-xs font-medium uppercase tracking-[0.2em] text-accent">Bizotic One</th>
                </tr>
              </thead>
              <tbody>
                {ROWS.map((r) => (
                  <tr key={r.feature} className="border-b border-cream/[0.06] last:border-b-0 transition-colors hover:bg-cream/5">
                    <td className="px-5 py-4 text-cream-muted">{r.feature}</td>
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-2 font-medium text-accent-2">
                        <Icon name="shield" small className="text-accent-2" />
                        {r.us}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Reveal>
        <Reveal delay={120} as="p" className="mt-5 text-xs text-cream-muted/80">
          Product capabilities change over time. Always check each vendor&apos;s current site for the latest details.
        </Reveal>
      </section>

      <GradientCTA
        title="See it for your firm"
        subtitle="Start a free trial or book a quick walkthrough."
        primary={{ href: '/signup', label: 'Start free trial' }}
        secondary={{ demo: true, label: 'Book a demo' }}
      />
    </main>
  )
}
