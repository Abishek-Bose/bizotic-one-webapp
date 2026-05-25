import { SectionEyebrow, GradientCTA } from '@/components/marketing/ui'

export const metadata = {
  title: 'GST filing deadlines (monthly) | Bizotic One',
  description:
    'Key recurring GST filing deadlines for Indian businesses and practices — GSTR-1, GSTR-3B, CMP-08, GSTR-9. Stay compliant with Bizotic One.',
  alternates: { canonical: '/gst-deadlines' },
}

const display = 'font-[family-name:var(--font-sora)]'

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
    <main>
      <section className="px-4 pt-16 pb-10 text-center sm:px-6 lg:px-8">
        <SectionEyebrow>Resource</SectionEyebrow>
        <h1 className={`${display} mx-auto mt-4 max-w-3xl text-4xl font-bold tracking-tight md:text-5xl`}>
          GST filing deadlines
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-slate-500">
          The recurring GST due dates Indian businesses and practices track every month and quarter.
          Always confirm against the latest CBIC notifications — extensions do happen.
        </p>
      </section>

      <section className="mx-auto max-w-4xl px-4 pb-12 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-slate-200 bg-slate-50 text-left text-slate-500">
              <th className="px-4 py-3 font-semibold">Return</th>
              <th className="px-4 py-3 font-semibold">Who files</th>
              <th className="px-4 py-3 font-semibold">Typical due date</th>
            </tr></thead>
            <tbody>
              {DEADLINES.map((d) => (
                <tr key={d.form} className="border-b border-slate-100">
                  <td className="px-4 py-3 font-medium text-slate-900">{d.form}</td>
                  <td className="px-4 py-3 text-slate-600">{d.who}</td>
                  <td className="px-4 py-3 text-slate-600">{d.due}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-xs text-slate-400">
          Indicative dates for general guidance, not tax advice. Verify against official CBIC/GSTN notifications.
        </p>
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
