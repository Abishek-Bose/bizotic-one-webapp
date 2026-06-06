import { Icon, SectionEyebrow, GradientCTA } from '@/components/marketing/ui'
import { MacbookFrame, PhoneFrame } from '@/components/marketing/DeviceFrames'
import Reveal from '@/components/marketing/motion/Reveal'
import SplitReveal from '@/components/marketing/motion/SplitReveal'
import { pageMetadata, breadcrumbJsonLd } from '@/lib/seo'
import JsonLd from '@/components/marketing/JsonLd'

export const metadata = pageMetadata({
  title: 'Security & Compliance — Bizotic One',
  description:
    'Bank-grade security for Indian CA, CS and tax practices — encryption, RBAC, JWT auth, India data residency, signed-URL storage and audit logs.',
  path: '/security',
})

const FEATURES = [
  { icon: 'lock', title: 'Encryption (transit & rest)', body: 'AES-256 encryption for data at rest and TLS for data in transit.' },
  { icon: 'users', title: 'Role-based access control', body: 'Granular RBAC to define permissions and data visibility per role.' },
  { icon: 'key', title: 'JWT authentication', body: 'Secure JSON Web Token authentication for user sessions and API access.' },
  { icon: 'cloud', title: 'AWS infrastructure', body: 'Hosted on secure, highly available AWS infrastructure within India.' },
  { icon: 'refresh', title: 'Automated backups', body: 'Daily automated backups with point-in-time recovery options.' },
  { icon: 'grid', title: 'Audit logs', body: 'Comprehensive logs of all system activities and data access.' },
]

const COMPLIANCE = [
  {
    heading: 'Data residency & integration',
    items: [
      { icon: 'pin', title: 'Data residency in India', body: 'All data is securely stored within India, complying with local regulations and ensuring data sovereignty.' },
      { icon: 'doc', title: 'Licensed GST portal integration', body: 'Direct, secure integration with the official GST portal using licensed APIs and protocols.' },
    ],
  },
  {
    heading: 'Access control & storage',
    items: [
      { icon: 'key', title: 'Least-privilege access protocols', body: 'Adherence to the principle of least privilege, limiting access to only what is necessary.' },
      { icon: 'shield', title: 'Secure storage with signed URLs', body: 'Files and documents are stored in private buckets, accessible only via time-limited signed URLs.' },
    ],
  },
]

export default function SecurityPage() {
  return (
    <main className="bg-char-950 text-cream">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Security', path: '/security' },
        ])}
      />
      {/* Hero + feature grid */}
      <section className="relative overflow-hidden px-4 pt-24 pb-28 sm:px-6 lg:px-8 lg:pt-36 lg:pb-36">
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute -right-[10%] -top-[10%] h-[560px] w-[560px] rounded-full bg-accent/15 blur-[140px]" />
          <div className="absolute -left-[12%] top-[24%] h-[440px] w-[440px] rounded-full bg-accent-2/12 blur-[120px]" />
          <div className="absolute inset-0 opacity-[0.04] [background-image:radial-gradient(#0c1a30_1px,transparent_1px)] [background-size:40px_40px]" />
        </div>
        <span className="watermark pointer-events-none absolute -top-6 right-0 hidden text-[16vw] font-display text-cream/[0.03] lg:block">
          Trust
        </span>

        <div className="relative mx-auto max-w-4xl text-center">
          <Reveal as="p">
            <SectionEyebrow>Security</SectionEyebrow>
          </Reveal>
          <SplitReveal
            as="h1"
            className="font-display mx-auto mt-6 max-w-3xl text-5xl font-medium leading-[0.95] tracking-tight text-cream md:text-7xl"
          >
            Your practice data, protected.
          </SplitReveal>
          <Reveal delay={150} as="p" className="mx-auto mt-8 max-w-2xl text-lg leading-relaxed text-cream-muted lg:text-xl">
            Bank-grade security measures ensure the confidentiality and integrity of your sensitive
            financial and GST data, designed specifically for Indian CA, CS and tax practices.
          </Reveal>
        </div>

        <div className="relative mx-auto mt-20 grid max-w-7xl grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <Reveal key={f.title} delay={i * 60}>
              <div className="group relative h-full overflow-hidden rounded-3xl border border-cream/12 bg-char-900 p-8 transition-all duration-300 hover:-translate-y-2 hover:border-accent/30 hover:bg-char-800">
                <div className="pointer-events-none absolute inset-x-0 -top-px h-px w-full bg-linear-to-r from-transparent via-accent/40 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                <span className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl border border-accent/15 bg-accent/10 text-accent transition-colors group-hover:border-accent/40 group-hover:bg-accent/20">
                  <Icon name={f.icon} />
                </span>
                <h3 className="font-display mb-2 text-lg font-bold text-cream">{f.title}</h3>
                <p className="text-sm leading-relaxed text-cream-muted">{f.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* RBAC product shot */}
      <section className="bg-char-900">
        <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6 lg:px-8 lg:py-28">
          <div className="grid items-center gap-16 md:grid-cols-2">
            <div>
              <Reveal as="p">
                <SectionEyebrow>Access control</SectionEyebrow>
              </Reveal>
              <SplitReveal
                as="h2"
                className="font-display mt-6 mb-6 text-4xl font-medium leading-[0.95] tracking-tight text-cream lg:text-5xl"
              >
                Per-role permissions, not per-user guesswork
              </SplitReveal>
              <Reveal delay={150} as="p" className="text-lg leading-relaxed text-cream-muted">
                Admins, sub-admins, BDMs, team leaders and members each see only the modules and
                records relevant to their role — enforced server-side on every request.
              </Reveal>
            </div>
            <Reveal delay={120} className="relative">
              <div className="absolute -inset-4 rounded-[2.5rem] bg-linear-to-tr from-accent/15 to-accent-2/15 blur-2xl lg:-inset-8" />
              <MacbookFrame
                src="/marketing-users.png"
                alt="User management and role-based access inside Bizotic One"
              />
            </Reveal>
          </div>
        </div>
      </section>

      {/* Compliance & data handling */}
      <section className="relative overflow-hidden px-4 py-28 sm:px-6 lg:px-8 lg:py-36">
        <span className="watermark pointer-events-none absolute -top-10 left-0 text-[18vw] font-display text-cream/[0.03]">
          Comply
        </span>
        <div className="relative mx-auto max-w-7xl">
          <div className="mb-20 text-center">
            <Reveal as="p">
              <SectionEyebrow>Compliance</SectionEyebrow>
            </Reveal>
            <SplitReveal
              as="h2"
              className="font-display mt-6 text-4xl font-medium leading-[0.95] tracking-tight text-cream lg:text-6xl"
            >
              Compliance &amp; data handling
            </SplitReveal>
          </div>

          <div className="grid grid-cols-1 gap-x-20 gap-y-12 md:grid-cols-2">
            {COMPLIANCE.map((col, ci) => (
              <Reveal key={col.heading} delay={ci * 80} className="space-y-10">
                <h3 className="border-b border-cream/12 pb-4 text-xl font-bold text-cream">
                  {col.heading}
                </h3>
                {col.items.map((item) => (
                  <div key={item.title} className="flex gap-5">
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
                      <Icon name={item.icon} />
                    </span>
                    <div>
                      <h4 className="mb-2 font-bold text-cream">{item.title}</h4>
                      <p className="text-sm leading-relaxed text-cream-muted">{item.body}</p>
                    </div>
                  </div>
                ))}
              </Reveal>
            ))}
          </div>

          {/* Audit log shot */}
          <Reveal delay={120} className="mx-auto mt-20 max-w-5xl">
            <div className="relative">
              <div className="absolute -inset-4 rounded-[2.5rem] bg-linear-to-tr from-accent/15 to-accent-2/15 blur-2xl lg:-inset-8" />
              <MacbookFrame
                src="/marketing-audit.png"
                alt="Audit log of system activity inside Bizotic One"
              />
            </div>
            <p className="mt-6 text-center text-sm text-cream-muted">
              Every sensitive action — logins, role changes, deletions, GST sync calls — lands in a
              searchable, exportable audit log.
            </p>
          </Reveal>
        </div>
      </section>

      {/* Infrastructure */}
      <section className="relative overflow-hidden bg-char-900 px-4 py-28 sm:px-6 lg:px-8 lg:py-36">
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute -left-[10%] top-[10%] h-[440px] w-[440px] rounded-full bg-accent-2/12 blur-[120px]" />
        </div>
        <div className="relative mx-auto grid max-w-6xl items-center gap-16 md:grid-cols-2">
          <div>
            <Reveal as="p">
              <SectionEyebrow>Infrastructure</SectionEyebrow>
            </Reveal>
            <SplitReveal
              as="h2"
              className="font-display mt-6 mb-6 text-4xl font-medium leading-[0.95] tracking-tight text-cream lg:text-5xl"
            >
              Built on trusted infrastructure
            </SplitReveal>
            <Reveal delay={150} as="p" className="mb-10 text-lg leading-relaxed text-cream-muted">
              Our platform leverages leading cloud and database providers for reliability and
              performance. Clients sign in over a secure portal — OTP first, never a shared password.
            </Reveal>
            <Reveal delay={250} className="flex flex-wrap items-center gap-10 text-cream-muted/80 md:gap-14">
              <span className="font-display text-4xl font-bold tracking-tighter">aws</span>
              <span className="font-display text-3xl font-bold tracking-tight">neon</span>
            </Reveal>
          </div>
          <Reveal delay={120} className="mx-auto w-65 md:w-75">
            <div className="relative">
              <div className="absolute -inset-6 rounded-[2.5rem] bg-linear-to-tr from-accent/15 to-accent-2/15 blur-2xl" />
              <PhoneFrame
                src="/marketing-portal-login.png"
                alt="Bizotic One client portal secure login"
              />
            </div>
          </Reveal>
        </div>
      </section>

      <GradientCTA
        title="Ready to secure your practice?"
        subtitle="Bring your firm's data into one workspace built for trust and compliance."
        primary={{ href: '/signup', label: 'Start free trial' }}
        secondary={{ href: '/contact', label: 'Talk to our team' }}
      />
    </main>
  )
}
