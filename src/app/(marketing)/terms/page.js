export const metadata = {
  title: 'Terms & Conditions — Bizotic One',
  description: 'Terms of service governing your use of Bizotic One.',
}

const display = 'font-[family-name:var(--font-sora)]'

// Placeholder copy. Replace with the agreement reviewed by your legal team
// before production launch.
export default function TermsPage() {
  return (
    <main className="bg-white">
      <article className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:py-24 lg:px-8">
        <header className="mb-10">
          <h1 className={`${display} text-4xl font-bold tracking-tight text-slate-900`}>
            Terms &amp; Conditions
          </h1>
          <p className="mt-3 text-sm text-slate-500">
            Effective {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </header>

        <section className="prose prose-slate max-w-none space-y-6 text-slate-600">
          <p>
            These terms govern your access to and use of Bizotic One, a software-as-a-service
            platform operated by Bizotic Technologies. By creating an account, you agree to be
            bound by these terms.
          </p>

          <h2 className="text-xl font-semibold text-slate-900">1. Account</h2>
          <p>
            You must provide accurate registration details and keep your credentials confidential.
            You are responsible for all activity on your account.
          </p>

          <h2 className="text-xl font-semibold text-slate-900">2. Acceptable use</h2>
          <p>
            You agree not to misuse the service, reverse-engineer it, or use it to send
            unauthorised communications, infringe third-party rights, or violate Indian law.
          </p>

          <h2 className="text-xl font-semibold text-slate-900">3. Subscription &amp; billing</h2>
          <p>
            Paid subscriptions are billed in advance per the plan you select. Trials convert to
            paid subscriptions only if you explicitly upgrade. You can cancel at any time from
            your billing settings.
          </p>

          <h2 className="text-xl font-semibold text-slate-900">4. Your data</h2>
          <p>
            You retain ownership of all data you upload. We process it solely to provide the
            service. See our{' '}
            <a href="/privacy" className="text-blue-600 underline">
              Privacy Policy
            </a>{' '}
            for details on handling, retention and your rights.
          </p>

          <h2 className="text-xl font-semibold text-slate-900">5. Service availability</h2>
          <p>
            We aim for high availability but do not guarantee uninterrupted service. Scheduled
            maintenance windows are communicated in advance where reasonably possible.
          </p>

          <h2 className="text-xl font-semibold text-slate-900">6. Termination</h2>
          <p>
            We may suspend or terminate accounts that breach these terms. You can close your
            account at any time; data export is available before deletion.
          </p>

          <h2 className="text-xl font-semibold text-slate-900">7. Limitation of liability</h2>
          <p>
            To the maximum extent permitted by law, Bizotic Technologies is not liable for
            indirect or consequential losses. Aggregate liability is capped at the amount you
            paid in the preceding twelve months.
          </p>

          <h2 className="text-xl font-semibold text-slate-900">8. Changes</h2>
          <p>
            We may update these terms; material changes will be notified by email or in-app
            announcement at least thirty days before they take effect.
          </p>

          <h2 className="text-xl font-semibold text-slate-900">9. Contact</h2>
          <p>
            Questions about these terms can be sent to{' '}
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
