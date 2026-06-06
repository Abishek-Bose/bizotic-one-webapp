import { SectionEyebrow, GradientCTA } from '@/components/marketing/ui'
import Reveal from '@/components/marketing/motion/Reveal'
import SplitReveal from '@/components/marketing/motion/SplitReveal'
import JsonLd from '@/components/marketing/JsonLd'
import { breadcrumbJsonLd } from '@/lib/seo'

export const metadata = {
  title: 'GST filing deadlines (monthly) | Bizotic One',
  description:
    'Key recurring GST filing deadlines for Indian businesses and practices — GSTR-1, GSTR-3B, CMP-08, GSTR-9. Stay compliant with Bizotic One.',
  alternates: { canonical: '/gst-deadlines' },
}

const DEADLINES = [
  { form: 'GSTR-1 (Monthly)', who: 'Taxpayers with turnover > ₹5 cr or not under QRMP', due: '11th of the following month' },
  { form: 'GSTR-1 (QRMP, IFF)', who: 'QRMP taxpayers (optional invoice furnishing)', due: '13th of the month following the quarter' },
  { form: 'GSTR-3B (Monthly)', who: 'Monthly filers', due: '20th of the following month' },
  { form: 'GSTR-3B (QRMP)', who: 'QRMP taxpayers', due: '22nd / 24th of month after quarter (state-wise)' },
  { form: 'CMP-08', who: 'Composition taxpayers', due: '18th of the month following the quarter' },
  { form: 'GSTR-9 / 9C', who: 'Annual return / reconciliation', due: '31st December of the next financial year' },
]

export default function GstDeadlinesPage() {
  return (
    <main className="bg-char-950 text-cream">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'GST filing deadlines', path: '/gst-deadlines' },
        ])}
      />
      <section className="relative overflow-hidden px-4 pt-24 pb-16 text-center sm:px-6 lg:px-8 lg:pt-36 lg:pb-24">
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute -right-[10%] -top-[10%] h-[560px] w-[560px] rounded-full bg-accent/15 blur-[140px]" />
          <div className="absolute -left-[12%] top-[24%] h-[440px] w-[440px] rounded-full bg-accent-2/12 blur-[120px]" />
          <div className="absolute inset-0 opacity-[0.04] [background-image:radial-gradient(#0c1a30_1px,transparent_1px)] [background-size:40px_40px]" />
        </div>
        <span className="watermark pointer-events-none absolute -top-6 right-0 hidden text-[16vw] font-display text-cream/[0.03] lg:block">GST</span>

        <Reveal as="p">
          <SectionEyebrow>Resource</SectionEyebrow>
        </Reveal>
        <SplitReveal as="h1" className="font-display mx-auto mt-6 max-w-3xl text-4xl font-medium leading-[0.95] tracking-tight text-cream md:text-6xl">
          GST filing deadlines
        </SplitReveal>
        <Reveal delay={150} as="p" className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-cream-muted">
          The recurring GST due dates Indian businesses and practices track every month and quarter.
          Always confirm against the latest CBIC notifications — extensions do happen.
        </Reveal>
      </section>

      <section className="mx-auto max-w-4xl px-4 pb-24 sm:px-6 lg:px-8">
        <Reveal>
          <div className="overflow-hidden rounded-2xl border border-cream/12 bg-char-900">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-cream/12 bg-char-800 text-left text-cream-muted/80">
                <th className="px-4 py-3 font-semibold uppercase tracking-wider">Return</th>
                <th className="px-4 py-3 font-semibold uppercase tracking-wider">Who files</th>
                <th className="px-4 py-3 font-semibold uppercase tracking-wider">Typical due date</th>
              </tr></thead>
              <tbody>
                {DEADLINES.map((d, i) => (
                  <tr key={d.form} className="border-b border-cream/[0.08] transition-colors hover:bg-cream/5">
                    <td className="px-4 py-3 font-medium text-cream">
                      <span className="bg-linear-to-r from-accent to-accent-2 bg-clip-text text-transparent">{d.form}</span>
                    </td>
                    <td className="px-4 py-3 text-cream-muted">{d.who}</td>
                    <td className="px-4 py-3 text-cream-muted">{d.due}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Reveal>
        <Reveal delay={120} as="p" className="mt-4 text-xs text-cream-muted/60">
          Indicative dates for general guidance, not tax advice. Verify against official CBIC/GSTN notifications.
        </Reveal>
      </section>

      <GradientCTA
        title="Never miss a filing again"
        subtitle="Bizotic One tracks every client’s GST deadlines and statuses in one place."
        primary={{ href: '/signup', label: 'Start free trial' }}
        secondary={{ href: '/features', label: 'See features' }}
      />
    </main>
  )
}
