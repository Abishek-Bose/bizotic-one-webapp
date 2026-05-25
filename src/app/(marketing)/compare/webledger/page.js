import { SectionEyebrow, GradientCTA } from '@/components/marketing/ui'

export const metadata = {
  title: 'Bizotic One vs WebLedger — an honest comparison',
  description:
    'How Bizotic One compares to WebLedger for Indian CA, CS and tax practices — unified workspace, client portal, billing flexibility and a self-serve free trial.',
  alternates: { canonical: '/compare/webledger' },
}

const display = 'font-[family-name:var(--font-sora)]'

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
    <main>
      <section className="px-4 pt-16 pb-10 text-center sm:px-6 lg:px-8">
        <SectionEyebrow>Comparison</SectionEyebrow>
        <h1 className={`${display} mx-auto mt-4 max-w-3xl text-4xl font-bold tracking-tight md:text-5xl`}>
          Bizotic One vs WebLedger
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-slate-500">
          Both serve Indian accounting and tax practices. Here&apos;s what Bizotic One offers — so you can
          decide what fits your firm. Comparing two products? We recommend trialing each.
        </p>
      </section>

      <section className="mx-auto max-w-3xl px-4 pb-12 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-slate-200 bg-slate-50 text-left text-slate-500">
              <th className="px-4 py-3 font-semibold">Capability</th>
              <th className="px-4 py-3 font-semibold">Bizotic One</th>
            </tr></thead>
            <tbody>
              {ROWS.map((r) => (
                <tr key={r.feature} className="border-b border-slate-100">
                  <td className="px-4 py-3 text-slate-700">{r.feature}</td>
                  <td className="px-4 py-3 font-medium text-emerald-700">{r.us}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-xs text-slate-400">
          Product capabilities change over time. Always check each vendor&apos;s current site for the latest details.
        </p>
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
