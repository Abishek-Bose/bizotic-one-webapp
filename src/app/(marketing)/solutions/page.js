import { Icon, SectionEyebrow, CheckList, GradientCTA } from '@/components/marketing/ui'

export const metadata = {
  title: 'Solutions — Bizotic One',
  description:
    'Bizotic One for accounting & tax practices and for the businesses they serve — GST, invoicing, CRM and a client portal in one workspace.',
}

const display = 'font-[family-name:var(--font-sora)]'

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
    <main>
      <section className="px-4 pt-16 pb-20 text-center">
        <SectionEyebrow>Solutions</SectionEyebrow>
        <h1 className={`${display} mx-auto mt-4 max-w-3xl text-4xl font-bold tracking-tight md:text-5xl`}>
          One platform, built for both sides of the work
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-slate-500">
          Whether you run a practice or a business, Bizotic One keeps compliance, billing and
          collaboration in a single workspace.
        </p>
      </section>

      <section className="mx-auto max-w-7xl space-y-16 px-4 pb-8 sm:px-6 lg:px-8">
        {SEGMENTS.map((s) => (
          <div key={s.title} className="grid items-center gap-12 rounded-3xl border border-slate-100 bg-white p-8 shadow-sm md:grid-cols-2 md:p-12">
            <div>
              <span className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Icon name={s.icon} />
              </span>
              <SectionEyebrow>{s.eyebrow}</SectionEyebrow>
              <h2 className={`${display} mt-3 text-2xl font-bold`}>{s.title}</h2>
              <p className="mt-3 leading-relaxed text-slate-500">{s.body}</p>
            </div>
            <CheckList items={s.points} />
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 text-center sm:px-6 lg:px-8">
        <h3 className={`${display} mb-8 text-2xl font-bold`}>Industries we cover</h3>
        <div className="flex flex-wrap justify-center gap-3">
          {INDUSTRIES.map((i) => (
            <span key={i} className="rounded-full border border-slate-200 bg-white px-5 py-2 text-sm font-medium text-slate-600">{i}</span>
          ))}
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
