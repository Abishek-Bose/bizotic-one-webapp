export const metadata = {
  title: 'Privacy Policy — Bizotic One',
  description: 'How Bizotic One collects, uses, stores and protects your data.',
}

const display = 'font-[family-name:var(--font-sora)]'

// Placeholder copy. Replace with the policy reviewed by your legal team before
// production launch.
export default function PrivacyPage() {
  return (
    <main className="bg-white">
      <article className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:py-24 lg:px-8">
        <header className="mb-10">
          <h1 className={`${display} text-4xl font-bold tracking-tight text-slate-900`}>
            Privacy Policy
          </h1>
          <p className="mt-3 text-sm text-slate-500">
            Effective {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </header>

        <section className="prose prose-slate max-w-none space-y-6 text-slate-600">
          <p>
            Bizotic Technologies (&quot;we&quot;) operates the Bizotic One platform. This policy
            explains what data we collect, why we collect it, how we store it, and your rights.
          </p>

          <h2 className="text-xl font-semibold text-slate-900">Data we collect</h2>
          <ul className="list-disc space-y-1 pl-6">
            <li>Account details you provide: name, email, phone, firm name, GSTIN.</li>
            <li>Client and operational data you upload: clients, deals, tasks, invoices, filings, documents.</li>
            <li>Usage metadata: IP address, browser, timestamps, audit log of significant actions.</li>
          </ul>

          <h2 className="text-xl font-semibold text-slate-900">How we use it</h2>
          <p>
            We process your data solely to deliver the service: authentication, data display,
            notification delivery, billing, support, and required compliance reporting. We do not
            sell your data, and we do not use it to train third-party AI models.
          </p>

          <h2 className="text-xl font-semibold text-slate-900">Storage &amp; security</h2>
          <p>
            Data is stored on infrastructure hosted within India (Neon Postgres + AWS S3) with
            encryption in transit (TLS) and at rest (AES-256). File uploads are served via
            time-limited signed URLs. Passwords are hashed with bcrypt; we never store plaintext
            credentials.
          </p>

          <h2 className="text-xl font-semibold text-slate-900">Sub-processors</h2>
          <p>
            We use a small set of trusted vendors to deliver the service: Neon (database), AWS
            (file storage and email), Razorpay (payment processing), Pusher (real-time chat),
            Masters India (GST portal sync), and the Anthropic API (optional AI assist).
          </p>

          <h2 className="text-xl font-semibold text-slate-900">Retention</h2>
          <p>
            Account data is retained while your subscription is active. After cancellation, data
            is retained for 30 days for export and recovery, then deleted permanently.
          </p>

          <h2 className="text-xl font-semibold text-slate-900">Your rights</h2>
          <p>
            You can access, correct, export or delete your data at any time via your account
            settings, or by writing to us. We respond to data subject requests within thirty days.
          </p>

          <h2 className="text-xl font-semibold text-slate-900">Cookies</h2>
          <p>
            We use a small number of essential cookies to keep you signed in and to maintain
            session security. We do not use third-party advertising or tracking cookies.
          </p>

          <h2 className="text-xl font-semibold text-slate-900">Contact</h2>
          <p>
            For privacy questions, write to{' '}
            <a href="mailto:support@bizotic.in" className="text-blue-600 underline">
              support@bizotic.in
            </a>
            .
          </p>
        </section>
      </article>
    </main>
  )
}
