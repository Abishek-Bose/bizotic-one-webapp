import { Icon, SectionEyebrow, GradientCTA, BrowserMock } from '@/components/marketing/ui'

export const metadata = {
  title: 'Features — Bizotic One',
  description:
    'GST filings, invoicing, client CRM, tasks, team & HR — everything an Indian practice runs on, in one app.',
}

const display = 'font-[family-name:var(--font-sora)]'

const BLOCKS = [
  {
    title: 'GST filings & notices',
    body: 'Track GSTR-1, 3B and 9 statuses effortlessly. Fetch returns and notices straight from the GST portal, monitor filing status, and get real-time notice alerts.',
    widths: ['33%', '100%', '83%', '100%'],
  },
  {
    title: 'Invoicing & billing',
    body: 'Create professional multi-firm GST invoices, share as a PDF or public link, automate recurring billing, and track payments — all in one place.',
    widths: ['25%', '100%', '100%', '75%'],
  },
  {
    title: 'Clients, deals & leads CRM',
    body: 'Centralize client records, manage sales pipelines with customizable stages, and track Digital Signature Certificate (DSC) expiry dates proactively.',
    widths: ['50%', '100%', '80%', '100%'],
  },
  {
    title: 'Team & HR',
    body: 'Manage attendance, leave requests, WFH status and daily reports — with role-based access permissions for secure team collaboration.',
    widths: ['33%', '100%', '100%', '66%'],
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
    <main>
      {/* Hero header */}
      <section className="px-4 pt-16 pb-20 text-center">
        <SectionEyebrow>Features</SectionEyebrow>
        <h1 className={`${display} mx-auto mt-4 max-w-3xl text-4xl font-bold tracking-tight md:text-5xl`}>
          Everything your firm runs on
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-slate-500">
          A unified workspace built for Indian CA, CS, CMA and tax practices — manage clients, GST,
          billing and your team seamlessly.
        </p>
      </section>

      {/* Alternating feature blocks */}
      <section className="mx-auto max-w-7xl space-y-28 px-4 py-8 sm:px-6 lg:px-8">
        {BLOCKS.map((b, i) => {
          const imageFirst = i % 2 === 1
          return (
            <div key={b.title} className="grid items-center gap-12 md:grid-cols-2">
              <div className={imageFirst ? 'order-1' : 'order-2 md:order-1'}>
                {imageFirst ? <BrowserMock widths={b.widths} /> : <FeatureText title={b.title} body={b.body} />}
              </div>
              <div className={imageFirst ? 'order-2' : 'order-1 md:order-2'}>
                {imageFirst ? <FeatureText title={b.title} body={b.body} /> : <BrowserMock widths={b.widths} />}
              </div>
            </div>
          )
        })}
      </section>

      {/* Secondary feature cards */}
      <section className="mx-auto max-w-7xl border-t border-slate-100 px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {SECONDARY.map((c) => (
            <div
              key={c.title}
              className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm transition-shadow hover:shadow-md"
            >
              <span className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Icon name={c.icon} />
              </span>
              <h4 className={`${display} mb-2 text-lg font-bold`}>{c.title}</h4>
              <p className="text-sm leading-relaxed text-slate-500">{c.body}</p>
            </div>
          ))}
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
      <h3 className={`${display} mb-4 text-2xl font-bold text-slate-900`}>{title}</h3>
      <p className="leading-relaxed text-slate-500">{body}</p>
    </div>
  )
}
