import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getAuthUser } from '@/lib/auth'
import { Icon, CheckList, SectionEyebrow, GradientCTA } from '@/components/marketing/ui'
import { BookDemoButton } from '@/components/marketing/BookDemoModal'
import { MacbookFrame, PhoneFrame } from '@/components/marketing/DeviceFrames'
import Reveal from '@/components/marketing/motion/Reveal'
import SplitReveal from '@/components/marketing/motion/SplitReveal'

const DASHBOARD_MAP = {
  admin: '/admin/dashboard',
  'sub-admin': '/admin/dashboard',
  bdm: '/bdm/dashboard',
  team_leader: '/leader/dashboard',
  team_member: '/member/dashboard',
}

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
    <main className="overflow-hidden bg-char-950">
      {/* ── Hero ───────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden pt-24 pb-28 lg:pt-36 lg:pb-44">
        {/* Cinematic ambient mesh — blue/teal glow on charcoal */}
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute -right-[10%] -top-[10%] h-[560px] w-[560px] rounded-full bg-accent/15 blur-[140px]" />
          <div className="absolute -left-[12%] top-[24%] h-[440px] w-[440px] rounded-full bg-accent-2/12 blur-[120px]" />
          <div className="absolute left-[28%] -top-[18%] h-[640px] w-[640px] rounded-full bg-accent/[0.06] blur-[140px]" />
          <div className="absolute inset-0 opacity-[0.04] [background-image:radial-gradient(#0c1a30_1px,transparent_1px)] [background-size:40px_40px]" />
        </div>

        {/* Giant ghost watermark */}
        <span className="watermark pointer-events-none absolute -top-6 right-0 hidden text-[16vw] font-display text-cream/[0.03] lg:block">
          One
        </span>

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-16 lg:grid-cols-2">
            <div className="relative z-10 text-center lg:text-left">
              <Reveal as="p">
                <span className="mb-8 inline-flex items-center gap-2 rounded-full border border-cream/12 bg-cream/5 px-4 py-1.5 text-xs font-semibold tracking-wide text-cream-muted backdrop-blur-sm">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75"></span>
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-accent"></span>
                  </span>
                  Built for CA, CS, CMA &amp; tax firms
                </span>
              </Reveal>

              <SplitReveal
                as="h1"
                className="font-display mb-8 text-5xl font-medium leading-[0.95] tracking-tight text-cream lg:text-7xl"
              >
                Run your entire practice in one workspace.
              </SplitReveal>

              <Reveal delay={150} as="p" className="mx-auto mb-10 max-w-xl text-lg leading-relaxed text-cream-muted lg:mx-0 lg:text-xl">
                Streamline GST filings, manage invoicing, centralize your client CRM and track tasks
                from a single unified platform built for Indian practices.
              </Reveal>

              <Reveal delay={250} className="flex flex-wrap justify-center gap-4 lg:justify-start">
                <Link
                  href="/signup"
                  className="group relative overflow-hidden rounded-full bg-linear-to-r from-accent to-accent-2 px-10 py-4 text-base font-bold text-white shadow-xl shadow-black/40 transition-all hover:scale-105 active:scale-95"
                >
                  <span className="relative z-10">Start free trial</span>
                  <div className="absolute inset-0 -z-0 bg-linear-to-r from-white/0 via-white/25 to-white/0 translate-x-[-100%] transition-transform duration-700 group-hover:translate-x-[100%]" />
                </Link>
                <BookDemoButton className="rounded-full border border-cream/25 bg-cream/5 px-10 py-4 text-base font-bold text-cream backdrop-blur-sm transition-all hover:bg-cream/10 hover:scale-105 active:scale-95">
                  Book a demo
                </BookDemoButton>
              </Reveal>

              <Reveal delay={350} className="mt-8 flex items-center justify-center gap-6 text-xs text-cream-muted/80 lg:justify-start">
                <span className="flex items-center gap-1.5">
                  <span className="font-bold text-accent-2">✓</span> 14-day free trial
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="font-bold text-accent-2">✓</span> No credit card
                </span>
              </Reveal>
            </div>

            <Reveal delay={200} className="relative lg:pt-10">
              {/* Ambient glow behind the MacBook */}
              <div className="absolute -inset-4 rounded-[2.5rem] bg-linear-to-tr from-accent/15 to-accent-2/15 blur-2xl lg:-inset-8" />
              <div className="relative mx-auto max-w-[600px] lg:mx-0">
                <MacbookFrame
                  src="/marketing-dashboard.png"
                  alt="The Bizotic admin dashboard showing the onboarding checklist and KPI tiles"
                />
                {/* Floating trust badge — "Filing accuracy 99.9%" social proof. */}
                <div className="absolute -bottom-2 -left-4 z-20 hidden rounded-2xl border border-cream/12 bg-char-800/95 p-4 shadow-xl shadow-black/40 backdrop-blur-md sm:block lg:-bottom-6 lg:-left-6 lg:p-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent-2/15 text-accent-2">
                      <Icon name="chart" small />
                    </div>
                    <div>
                      <p className="text-[10px] font-medium text-cream-muted/80">Filing accuracy</p>
                      <p className="font-display text-lg font-bold text-cream">99.9%</p>
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── Built-for strip ────────────────────────────────────────────── */}
      <section className="relative border-y border-cream/12 bg-char-900 py-16">
        <div className="mx-auto max-w-7xl px-4 text-center">
          <Reveal as="p" className="mb-8 font-label text-xs font-medium uppercase tracking-[0.35em] text-cream-muted/80">
            Built for Indian CA, CS, CMA &amp; tax practices
          </Reveal>
          <div className="flex flex-wrap items-center justify-center gap-3 md:gap-4">
            {INDUSTRIES.map((i, idx) => (
              <Reveal key={i} delay={idx * 60}>
                <span className="rounded-full border border-cream/12 bg-cream/5 px-4 py-1.5 text-sm font-medium text-cream-muted">
                  {i}
                </span>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Product pillars ────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-char-950 py-28 lg:py-36">
        <span className="watermark pointer-events-none absolute -top-10 left-0 text-[18vw] font-display text-cream/[0.03]">
          Suite
        </span>

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-20 text-center">
            <Reveal as="p">
              <SectionEyebrow>The Suite</SectionEyebrow>
            </Reveal>
            <SplitReveal
              as="h2"
              className="font-display mt-6 text-4xl font-medium leading-[0.95] tracking-tight text-cream lg:text-6xl"
            >
              Three products, one platform
            </SplitReveal>
            <Reveal delay={150} as="p" className="mx-auto mt-6 max-w-2xl text-lg text-cream-muted">
              Everything you need to run your practice efficiently, from billing to compliance.
            </Reveal>
          </div>

          <div className="grid gap-8 md:grid-cols-3">
            {PILLARS.map((p, i) => (
              <Reveal key={p.title} delay={i * 60}>
                <div className="group relative h-full overflow-hidden rounded-3xl border border-cream/12 bg-char-900 p-10 transition-all duration-300 hover:-translate-y-2 hover:border-accent/30 hover:bg-char-800">
                  <div className="pointer-events-none absolute inset-x-0 -top-px h-px w-full bg-linear-to-r from-transparent via-accent/40 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                  <span className="mb-8 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/10 text-accent transition-colors group-hover:bg-accent group-hover:text-white">
                    <Icon name={p.icon} />
                  </span>
                  <h3 className="font-display mb-4 text-2xl font-bold text-cream">{p.title}</h3>
                  <p className="mb-8 leading-relaxed text-cream-muted">{p.body}</p>
                  <Link href="/features" className="inline-flex items-center gap-2 font-bold text-accent transition-all group-hover:gap-3">
                    Explore {p.title.split(' ')[1]} <span aria-hidden>→</span>
                  </Link>
                </div>
              </Reveal>
            ))}
          </div>

          {/* Product showcase — MacBook + iPhone */}
          <div className="mt-28 lg:mt-36">
            <div className="mb-16 text-center">
              <Reveal as="p">
                <SectionEyebrow>See it in action</SectionEyebrow>
              </Reveal>
              <SplitReveal
                as="h3"
                className="font-display mt-6 text-3xl font-medium leading-[0.98] tracking-tight text-cream lg:text-5xl"
              >
                Designed for desktop. Built for the phone in your pocket.
              </SplitReveal>
              <Reveal delay={150} as="p" className="mx-auto mt-6 max-w-2xl text-base text-cream-muted lg:text-lg">
                The same dashboard your team uses to file GST and chase invoices reformats
                gracefully for a quick check-in from anywhere.
              </Reveal>
            </div>

            <Reveal delay={100} className="relative mx-auto max-w-5xl">
              {/* Blue-teal wash behind the showcase */}
              <div className="pointer-events-none absolute -inset-4 -z-10 rounded-[3rem] bg-linear-to-tr from-accent/10 via-transparent to-accent-2/10 blur-2xl lg:-inset-12" />

              <div className="relative">
                <MacbookFrame
                  src="/marketing-dashboard.png"
                  alt="Bizotic admin dashboard on a laptop"
                />
                <div className="absolute -bottom-8 left-2 z-10 hidden w-[22%] max-w-[210px] md:block lg:-bottom-12 lg:left-6">
                  <PhoneFrame
                    src="/marketing-mobile-dashboard.png"
                    alt="Bizotic admin dashboard on a phone"
                  />
                </div>
              </div>
            </Reveal>
          </div>

          {/* Feature grid */}
          <div className="mt-28 rounded-[3rem] border border-cream/12 bg-char-900 p-8 lg:p-16">
            <SplitReveal
              as="h3"
              className="font-display mb-12 text-center text-3xl font-medium tracking-tight text-cream lg:text-4xl"
            >
              Everything your firm runs on
            </SplitReveal>
            <div className="grid gap-6 md:grid-cols-3">
              {FEATURES.map((f, i) => (
                <Reveal key={f.title} delay={i * 60}>
                  <div className="group h-full rounded-2xl border border-cream/12 bg-char-800 p-8 transition-all hover:border-accent/30 hover:bg-char-700">
                    <div className="mb-6 flex items-center gap-4">
                      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent/10 text-accent transition-transform group-hover:scale-110">
                        <Icon name={f.icon} small />
                      </span>
                      <h4 className="text-lg font-bold text-cream">{f.title}</h4>
                    </div>
                    <p className="text-sm leading-relaxed text-cream-muted">{f.body}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Stats band ─────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-char-900 py-24 text-cream">
        <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(#0078F0_1px,transparent_1px)] [background-size:40px_40px]" />
        <div className="absolute inset-0 bg-linear-to-b from-char-900 via-transparent to-char-900" />

        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 text-center md:grid-cols-3">
          {STATS.map((s, i) => (
            <Reveal
              key={s.label}
              delay={i * 80}
              className={`flex flex-col items-center ${i === 1 ? 'md:border-x md:border-cream/12 md:px-8' : ''}`}
            >
              <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-full bg-accent/10 text-accent">
                <Icon name={s.icon} />
              </div>
              <p className="font-display text-5xl font-bold tracking-tight text-cream">{s.value}</p>
              <p className="mt-2 text-base font-medium uppercase tracking-widest text-cream-muted/80">{s.label}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── For businesses / professionals split ───────────────────────── */}
      <section className="relative overflow-hidden bg-char-950 py-28 lg:py-36">
        <div className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[800px] w-[800px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/[0.07] blur-[120px]" />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-20 text-center">
            <Reveal as="p">
              <SectionEyebrow>Versatility</SectionEyebrow>
            </Reveal>
            <SplitReveal
              as="h2"
              className="font-display mt-6 text-4xl font-medium leading-[0.95] tracking-tight text-cream lg:text-6xl"
            >
              One app, two kinds of teams
            </SplitReveal>
          </div>
          <div className="grid gap-12 md:grid-cols-2">
            <Reveal>
              <div className="group h-full rounded-[2.5rem] border border-cream/12 bg-char-900 p-12 transition-all duration-300 hover:border-accent/30 hover:bg-char-800">
                <div className="mb-8 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-accent/10 text-accent">
                  <Icon name="briefcase" />
                </div>
                <h3 className="font-display mb-8 text-2xl font-bold text-cream">For CAs &amp; tax professionals</h3>
                <CheckList items={FOR_PROS} />
              </div>
            </Reveal>
            <Reveal delay={120}>
              <div className="group h-full rounded-[2.5rem] border border-cream/12 bg-char-900 p-12 transition-all duration-300 hover:border-accent-2/30 hover:bg-char-800">
                <div className="mb-8 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-accent-2/15 text-accent-2">
                  <Icon name="users" />
                </div>
                <h3 className="font-display mb-8 text-2xl font-bold text-cream">For SMEs &amp; business owners</h3>
                <CheckList items={FOR_BIZ} />
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── Industries ─────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-char-900 py-24">
        <div className="mx-auto max-w-7xl px-4 text-center">
          <SplitReveal
            as="h2"
            className="font-display mb-12 text-2xl font-medium tracking-tight text-cream lg:text-3xl"
          >
            Built for every kind of practice
          </SplitReveal>
          <div className="flex flex-wrap justify-center gap-4">
            {INDUSTRIES.map((i, idx) => (
              <Reveal key={i} delay={idx * 60}>
                <span className="cursor-default rounded-full border border-cream/12 bg-cream/5 px-8 py-3 text-sm font-bold text-cream-muted transition-all hover:border-accent/30 hover:bg-cream/10 hover:text-cream">
                  {i}
                </span>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Early access ───────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-char-950 py-28 lg:py-36">
        <span className="watermark pointer-events-none absolute -bottom-10 right-0 text-[16vw] font-display text-cream/[0.03]">
          Launch
        </span>
        <div className="relative mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <Reveal as="p">
            <SectionEyebrow>New Launch</SectionEyebrow>
          </Reveal>
          <SplitReveal
            as="h2"
            className="font-display mt-6 text-4xl font-medium leading-[0.95] tracking-tight text-cream lg:text-6xl"
          >
            Be among the first practices
          </SplitReveal>
          <Reveal delay={150} as="p" className="mx-auto mt-8 max-w-2xl text-lg leading-relaxed text-cream-muted">
            Bizotic One is newly launched. Start your free trial today, shape the roadmap with your feedback,
            and run your whole practice — clients, GST, billing, tasks and team — in one place.
          </Reveal>
          <Reveal delay={250} className="mt-12 flex flex-wrap justify-center gap-4">
            <Link href="/signup" className="rounded-full bg-linear-to-r from-accent to-accent-2 px-8 py-4 text-base font-bold text-white shadow-lg shadow-black/40 transition-all hover:scale-105 active:scale-95">
              Start free trial
            </Link>
            <Link href="/contact" className="rounded-full border border-cream/25 bg-cream/5 px-8 py-4 text-base font-bold text-cream backdrop-blur-sm transition-all hover:bg-cream/10 hover:scale-105 active:scale-95">
              Talk to us
            </Link>
          </Reveal>
        </div>
      </section>

      {/* ── Final CTA ──────────────────────────────────────────────────── */}
      <GradientCTA
        title="Bring your practice into one place."
        subtitle="Start your 14-day free trial today — set up your firm in minutes."
        primary={{ href: '/signup', label: 'Start free trial' }}
        secondary={{ href: '/contact', label: 'Talk to sales' }}
      />
    </main>
  )
}

// DashboardMock (the hand-coded fake JSX dashboard) was replaced by
// MacbookFrame + the real /marketing-dashboard.png screenshot in the
// hero. The "Filing accuracy 99.9%" badge it carried lives on as a
// floating overlay next to the MacBook in the hero JSX above.
