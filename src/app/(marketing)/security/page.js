import { Icon, SectionEyebrow, GradientCTA } from '@/components/marketing/ui'
import { MacbookFrame, PhoneFrame } from '@/components/marketing/DeviceFrames'

export const metadata = {
  title: 'Security & Compliance — Bizotic One',
  description:
    'Bank-grade security for Indian CA, CS and tax practices — encryption, RBAC, JWT auth, India data residency, signed-URL storage and audit logs.',
}

const display = 'font-[family-name:var(--font-sora)]'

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
    <main>
      {/* Hero + feature grid */}
      <section className="bg-indigo-50/40 px-4 pt-16 pb-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl text-center">
          <SectionEyebrow>Security</SectionEyebrow>
          <h1 className={`${display} mx-auto mt-4 max-w-3xl text-4xl font-bold tracking-tight text-slate-900 md:text-5xl`}>
            Your practice data, protected.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-slate-500">
            Bank-grade security measures ensure the confidentiality and integrity of your sensitive
            financial and GST data, designed specifically for Indian CA, CS and tax practices.
          </p>
        </div>

        <div className="mx-auto mt-16 grid max-w-7xl grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm transition-shadow hover:shadow-md"
            >
              <span className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Icon name={f.icon} />
              </span>
              <h3 className={`${display} mb-2 text-lg font-bold text-slate-900`}>{f.title}</h3>
              <p className="text-sm leading-relaxed text-slate-500">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* RBAC product shot */}
      <section className="mx-auto max-w-6xl px-4 pt-20 pb-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 md:grid-cols-2">
          <div>
            <h2 className={`${display} mb-4 text-2xl font-bold text-slate-900 md:text-3xl`}>
              Per-role permissions, not per-user guesswork
            </h2>
            <p className="leading-relaxed text-slate-500">
              Admins, sub-admins, BDMs, team leaders and members each see only the modules and
              records relevant to their role — enforced server-side on every request.
            </p>
          </div>
          <MacbookFrame
            src="/marketing-users.png"
            alt="User management and role-based access inside Bizotic One"
          />
        </div>
      </section>

      {/* Compliance & data handling */}
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
        <h2 className={`${display} mb-16 text-center text-3xl font-bold text-slate-900`}>
          Compliance &amp; data handling
        </h2>
        <div className="grid grid-cols-1 gap-x-20 gap-y-12 md:grid-cols-2">
          {COMPLIANCE.map((col) => (
            <div key={col.heading} className="space-y-10">
              <h3 className="border-b border-slate-100 pb-4 text-xl font-bold text-slate-900">
                {col.heading}
              </h3>
              {col.items.map((item) => (
                <div key={item.title} className="flex gap-5">
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <Icon name={item.icon} />
                  </span>
                  <div>
                    <h4 className="mb-2 font-bold text-slate-900">{item.title}</h4>
                    <p className="text-sm leading-relaxed text-slate-500">{item.body}</p>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>

        {/* Audit log shot */}
        <div className="mx-auto mt-20 max-w-5xl">
          <MacbookFrame
            src="/marketing-audit.png"
            alt="Audit log of system activity inside Bizotic One"
          />
          <p className="mt-4 text-center text-sm text-slate-500">
            Every sensitive action — logins, role changes, deletions, GST sync calls — lands in a
            searchable, exportable audit log.
          </p>
        </div>
      </section>

      {/* Infrastructure */}
      <section className="bg-indigo-50/40 px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-6xl items-center gap-12 md:grid-cols-2">
          <div>
            <h2 className={`${display} mb-4 text-2xl font-bold text-slate-900 md:text-3xl`}>
              Built on trusted infrastructure
            </h2>
            <p className="mb-10 text-slate-500">
              Our platform leverages leading cloud and database providers for reliability and
              performance. Clients sign in over a secure portal — OTP first, never a shared password.
            </p>
            <div className="flex flex-wrap items-center gap-10 text-slate-400 md:gap-14">
              <span className="text-4xl font-bold tracking-tighter">aws</span>
              <span className="text-3xl font-bold tracking-tight">neon</span>
            </div>
          </div>
          <div className="mx-auto w-65 md:w-75">
            <PhoneFrame
              src="/marketing-portal-login.png"
              alt="Bizotic One client portal secure login"
            />
          </div>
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
