import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getAuthUser } from '@/lib/auth'
import { Icon, CheckList, SectionEyebrow, GradientCTA } from '@/components/marketing/ui'
import { BookDemoButton } from '@/components/marketing/BookDemoModal'

const DASHBOARD_MAP = {
  admin: '/admin/dashboard',
  'sub-admin': '/admin/dashboard',
  bdm: '/bdm/dashboard',
  team_leader: '/leader/dashboard',
  team_member: '/member/dashboard',
}

const display = 'font-[family-name:var(--font-sora)]'

const PILLARS = [
  {
    icon: 'book',
    title: 'Bizotic Books',
    body: 'Invoicing, estimates, recurring billing and payments — multi-firm GST invoices generated to PDF in seconds.',
  },
  {
    icon: 'briefcase',
    title: 'Bizotic Office',
    body: 'A full CRM for your practice: clients, deals, leads, pipelines and DSC tracking in one place.',
  },
  {
    icon: 'shield',
    title: 'Bizotic Compliance',
    body: 'Track GSTR-1/3B/9, fetch returns and notices straight from the portal, and never miss a deadline.',
  },
]

const FEATURES = [
  { icon: 'chart', title: 'GST filings & notices', body: 'Portal-connected GSTR-1/3B/9, returns and notices, fetched automatically.' },
  { icon: 'receipt', title: 'Invoicing & billing', body: 'Multi-firm GST invoices, estimates, proformas and recurring billing — PDF in seconds.' },
  { icon: 'users', title: 'Clients, deals & leads', body: 'A CRM built for practices — pipelines, client records and conversion.' },
  { icon: 'calendar', title: 'Tasks & deadlines', body: 'Assign work and track per-category filing deadlines across your team.' },
  { icon: 'clock', title: 'Attendance, leave & WFH', body: 'Attendance, leave, WFH and daily reports with role-based access.' },
  { icon: 'chat', title: 'Team chat & calendar', body: 'Keep conversations, calendars and reminders beside the work itself.' },
]

const STATS = [
  { icon: 'grid', value: '50+', label: 'Modules in one app' },
  { icon: 'plug', value: 'GSTN', label: 'Portal-connected filings' },
  { icon: 'calendar', value: '14-day', label: 'Free trial, no card' },
]

const FOR_PROS = [
  'Manage 100+ clients efficiently',
  'Portal-connected GST filing tracker',
  'DSC tracking & deadline calendars',
  'Client records & document sharing',
]
const FOR_BIZ = [
  'Simplified invoicing & payments',
  'Real-time receivables visibility',
  'GST-compliant accounting records',
  'Easy collaboration with your CA',
]

const INDUSTRIES = ['CA Firms', 'Tax Consultants', 'CS & CMA Practices', 'Accounting Outsourcing', 'SMEs & Startups', 'Retail & Trading']

export default async function LandingPage() {
  const user = await getAuthUser()
  if (user) redirect(DASHBOARD_MAP[user.role] || '/admin/dashboard')

  return (
    <main className="overflow-hidden">
      {/* Hero */}
      <section className="relative pt-20 pb-24 lg:pt-32 lg:pb-40">
        {/* Premium Mesh Background with Brand Colors */}
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute -right-[10%] -top-[10%] h-[500px] w-[500px] rounded-full bg-red-500/10 blur-[120px]" />
          <div className="absolute -left-[10%] top-[20%] h-[400px] w-[400px] rounded-full bg-orange-500/10 blur-[100px]" />
          <div className="absolute left-[30%] -top-[20%] h-[600px] w-[600px] rounded-full bg-red-600/5 blur-[120px]" />
        </div>

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-16 lg:grid-cols-2">
            <div className="relative z-10 text-center lg:text-left">
              <span className="mb-8 inline-flex items-center gap-2 rounded-full border border-red-100 bg-red-50/50 px-4 py-1.5 text-xs font-bold tracking-wide text-red-700 backdrop-blur-sm">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500"></span>
                </span>
                Built for CA, CS, CMA &amp; tax firms
              </span>
              <h1 className={`${display} mb-8 text-5xl font-extrabold leading-[1.1] tracking-tight lg:text-7xl`}>
                Run your entire practice in{' '}
                <span className="bg-linear-to-r from-red-600 via-orange-600 to-red-600 bg-clip-text text-transparent">
                  one workspace.
                </span>
              </h1>
              <p className="mx-auto mb-10 max-w-xl text-lg leading-relaxed text-slate-600 lg:mx-0 lg:text-xl">
                Streamline GST filings, manage invoicing, centralize your client CRM and track tasks
                from a single unified platform built for Indian practices.
              </p>
              <div className="flex flex-wrap justify-center gap-4 lg:justify-start">
                <Link
                  href="/signup"
                  className="group relative overflow-hidden rounded-full bg-linear-to-r from-red-600 to-orange-600 px-10 py-4 text-base font-bold text-white shadow-xl shadow-red-200 transition-all hover:shadow-2xl hover:shadow-red-300 active:scale-95"
                >
                  <span className="relative z-10">Start free trial</span>
                  <div className="absolute inset-0 -z-0 bg-linear-to-r from-white/0 via-white/20 to-white/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
                </Link>
                <BookDemoButton className="rounded-full border border-slate-200 bg-white/80 px-10 py-4 text-base font-bold text-slate-900 backdrop-blur-sm transition-all hover:bg-white hover:shadow-lg active:scale-95">
                  Book a demo
                </BookDemoButton>
              </div>
              <div className="mt-8 flex items-center justify-center gap-6 text-xs text-slate-400 lg:justify-start">
                <span className="flex items-center gap-1.5">
                  <span className="text-emerald-500 font-bold">✓</span> 14-day free trial
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="text-emerald-500 font-bold">✓</span> No credit card
                </span>
              </div>
            </div>

            <div className="relative lg:pt-10">
              <div className="absolute -inset-4 rounded-[2.5rem] bg-linear-to-tr from-red-500/10 to-orange-500/10 blur-2xl lg:-inset-8" />
              <DashboardMock />
            </div>
          </div>
        </div>
      </section>

      {/* Built-for strip */}
      <section className="relative border-y border-slate-100 bg-slate-50/40 py-16 backdrop-blur-xs">
        <div className="mx-auto max-w-7xl px-4 text-center">
          <p className="mb-8 text-sm font-semibold uppercase tracking-widest text-slate-400">
            Built for Indian CA, CS, CMA &amp; tax practices
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 md:gap-4">
            {INDUSTRIES.map((i) => (
              <span key={i} className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-sm font-medium text-slate-600">
                {i}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Product pillars */}
      <section className="relative bg-white py-32 lg:py-48">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-20 text-center">
            <SectionEyebrow>The Suite</SectionEyebrow>
            <h2 className={`${display} mt-4 text-4xl font-bold tracking-tight lg:text-5xl`}>Three products, one platform</h2>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-500">
              Everything you need to run your practice efficiently, from billing to compliance.
            </p>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            {PILLARS.map((p) => (
              <div key={p.title} className="group relative rounded-3xl border border-slate-100 bg-white p-10 shadow-sm transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl hover:shadow-red-500/10">
                <div className="absolute inset-x-0 -top-px h-px w-full bg-linear-to-r from-transparent via-red-500/20 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                <span className="mb-8 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600 transition-colors group-hover:bg-red-600 group-hover:text-white">
                  <Icon name={p.icon} />
                </span>
                <h3 className={`${display} mb-4 text-2xl font-bold text-slate-900`}>{p.title}</h3>
                <p className="mb-8 leading-relaxed text-slate-600">{p.body}</p>
                <Link href="/features" className="inline-flex items-center gap-2 font-bold text-red-600 transition-all group-hover:gap-3">
                  Explore {p.title.split(' ')[1]} <span aria-hidden>→</span>
                </Link>
              </div>
            ))}
          </div>

          {/* Feature grid */}
          <div className="mt-32 rounded-[3rem] bg-slate-50/50 p-8 lg:p-16">
            <h3 className={`${display} mb-12 text-center text-3xl font-bold`}>Everything your firm runs on</h3>
            <div className="grid gap-6 md:grid-cols-3">
              {FEATURES.map((f) => (
                <div key={f.title} className="group rounded-2xl border border-white bg-white/60 p-8 shadow-sm backdrop-blur-xs transition-all hover:bg-white hover:shadow-md">
                  <div className="mb-6 flex items-center gap-4">
                    <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white shadow-sm text-red-600 transition-transform group-hover:scale-110">
                      <Icon name={f.icon} small />
                    </span>
                    <h4 className="text-lg font-bold text-slate-900">{f.title}</h4>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-600">{f.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Stats band */}
      <section className="relative overflow-hidden bg-slate-950 py-24 text-white">
        <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(#14B8A6_1px,transparent_1px)] [background-size:40px_40px]" />
        <div className="absolute inset-0 bg-linear-to-b from-slate-950 via-transparent to-slate-950" />
        
        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 text-center md:grid-cols-3">
          {STATS.map((s, i) => (
            <div
              key={s.label}
              className={`flex flex-col items-center ${i === 1 ? 'md:border-x md:border-white/10 md:px-8' : ''}`}
            >
              <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-full bg-white/5 text-red-400">
                <Icon name={s.icon} />
              </div>
              <p className={`${display} text-5xl font-extrabold tracking-tight`}>{s.value}</p>
              <p className="mt-2 text-base font-medium text-slate-400 uppercase tracking-widest">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* For businesses / professionals split */}
      <section className="relative bg-white py-32 lg:py-48">
        <div className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[800px] w-[800px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-red-50/50 blur-[120px]" />
        
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-20 text-center">
            <SectionEyebrow>Versatility</SectionEyebrow>
            <h2 className={`${display} mt-4 text-4xl font-bold tracking-tight lg:text-5xl`}>One app, two kinds of teams</h2>
          </div>
          <div className="grid gap-12 md:grid-cols-2">
            <div className="group rounded-[2.5rem] border border-slate-100 bg-white p-12 shadow-sm transition-all duration-300 hover:shadow-2xl hover:shadow-red-500/5">
              <div className="mb-8 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <Icon name="briefcase" />
              </div>
              <h3 className={`${display} mb-8 text-2xl font-bold text-slate-900`}>For CAs &amp; tax professionals</h3>
              <CheckList items={FOR_PROS} />
            </div>
            <div className="group rounded-[2.5rem] border border-slate-100 bg-white p-12 shadow-sm transition-all duration-300 hover:shadow-2xl hover:shadow-orange-500/5">
              <div className="mb-8 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                <Icon name="users" />
              </div>
              <h3 className={`${display} mb-8 text-2xl font-bold text-slate-900`}>For SMEs &amp; business owners</h3>
              <CheckList items={FOR_BIZ} />
            </div>
          </div>
        </div>
      </section>

      {/* Industries */}
      <section className="relative overflow-hidden bg-white py-24">
        <div className="mx-auto max-w-7xl px-4 text-center">
          <h2 className={`${display} mb-12 text-2xl font-bold text-slate-900 tracking-tight`}>Built for every kind of practice</h2>
          <div className="flex flex-wrap justify-center gap-4">
            {INDUSTRIES.map((i) => (
              <span key={i} className="rounded-full border border-slate-100 bg-slate-50/50 px-8 py-3 text-sm font-bold text-slate-600 transition-all hover:bg-white hover:shadow-md hover:border-red-100 cursor-default">
                {i}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Early access */}
      <section className="relative bg-slate-50 py-32 lg:py-48">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <SectionEyebrow>New Launch</SectionEyebrow>
          <h2 className={`${display} mt-6 text-4xl font-extrabold tracking-tight text-slate-900 lg:text-5xl`}>Be among the first practices</h2>
          <p className="mx-auto mt-8 max-w-2xl text-lg leading-relaxed text-slate-500">
            Bizotic One is newly launched. Start your free trial today, shape the roadmap with your feedback,
            and run your whole practice — clients, GST, billing, tasks and team — in one place.
          </p>
          <div className="mt-12 flex flex-wrap justify-center gap-4">
            <Link href="/signup" className="rounded-full bg-red-600 px-8 py-4 text-base font-bold text-white shadow-lg shadow-red-100 transition-all hover:bg-red-700 hover:scale-105 active:scale-95">
              Start free trial
            </Link>
            <Link href="/contact" className="rounded-full border border-slate-200 bg-white px-8 py-4 text-base font-bold text-slate-700 transition-all hover:bg-slate-50 hover:scale-105 active:scale-95">
              Talk to us
            </Link>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <GradientCTA
        title="Bring your practice into one place."
        subtitle="Start your 14-day free trial today — set up your firm in minutes."
        primary={{ href: '/signup', label: 'Start free trial' }}
        secondary={{ href: '/contact', label: 'Talk to sales' }}
      />
    </main>
  )
}

function DashboardMock() {
  return (
    <div className="relative mx-auto max-w-[600px] perspective-1000 lg:mx-0">
      {/* Floating Glows */}
      <div className="absolute -left-20 -top-20 -z-10 h-64 w-64 rounded-full bg-red-500/10 blur-3xl animate-pulse" />
      <div className="absolute -bottom-20 -right-20 -z-10 h-64 w-64 rounded-full bg-orange-500/10 blur-3xl animate-pulse delay-700" />
      
      <div className="relative z-10 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_32px_64px_-16px_rgba(0,0,0,0.12)] transition-transform duration-700 hover:rotate-y-[-2deg] hover:rotate-x-[1deg]">
        <div className="flex items-center gap-1.5 border-b border-slate-100 bg-slate-50/80 px-4 py-3 backdrop-blur-sm">
          <div className="flex gap-1.5">
            <span className="h-3 w-3 rounded-full bg-red-400/80" />
            <span className="h-3 w-3 rounded-full bg-yellow-400/80" />
            <span className="h-3 w-3 rounded-full bg-green-400/80" />
          </div>
          <div className="ml-4 flex-1">
            <div className="mx-auto max-w-[200px] rounded-md bg-white/50 py-1 text-center text-[10px] text-slate-400 border border-slate-200/50">
              app.bizotic.one/dashboard
            </div>
          </div>
        </div>
        
        <div className="space-y-6 p-6">
          <div className="grid grid-cols-3 gap-4">
            {[
              { k: 'Filings due', v: '12', c: 'text-red-600' },
              { k: 'Invoices', v: '₹4.2L', c: 'text-orange-600' },
              { k: 'Open deals', v: '38', c: 'text-red-600' },
            ].map((c) => (
              <div key={c.k} className="group rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white hover:shadow-md hover:border-red-100">
                <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">{c.k}</p>
                <p className={`${display} mt-1 text-xl font-bold ${c.c}`}>{c.v}</p>
              </div>
            ))}
          </div>
          
          <div className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-800">GST filing status</p>
                <p className="text-[9px] text-slate-400">Quarterly performance</p>
              </div>
              <span className="rounded-full bg-red-50 px-2.5 py-1 text-[9px] font-bold text-red-600">
                +14.2%
              </span>
            </div>
            <div className="flex h-32 items-end gap-3 px-2">
              {[40, 65, 50, 80, 60, 95, 72].map((h, i) => (
                <div 
                  key={i} 
                  className="group relative flex-1"
                >
                  <div 
                    className="w-full rounded-t-lg bg-linear-to-t from-red-500 via-red-400 to-orange-400 transition-all duration-500 group-hover:from-red-600 group-hover:to-orange-500" 
                    style={{ height: `${h}%` }} 
                  />
                  <div className="absolute -top-6 left-1/2 -translate-x-1/2 rounded bg-slate-800 px-1.5 py-0.5 text-[8px] font-bold text-white opacity-0 transition-opacity group-hover:opacity-100">
                    {h}%
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      
      {/* Decorative Badge */}
      <div className="absolute -bottom-6 -left-6 z-20 animate-bounce-subtle rounded-2xl border border-slate-100 bg-white/90 p-5 shadow-xl backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-500">
            <Icon name="chart" small />
          </div>
          <div>
            <p className="text-[10px] font-medium text-slate-400">Filing accuracy</p>
            <p className={`${display} text-lg font-bold text-slate-800`}>99.9%</p>
          </div>
        </div>
      </div>
    </div>
  )
}
