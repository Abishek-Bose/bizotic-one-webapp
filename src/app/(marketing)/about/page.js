import Link from 'next/link'

export const metadata = { title: 'About — Bizotic' }

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-4xl font-bold text-gray-900">Built for Indian accounting practices</h1>
      <p className="mt-5 text-lg text-gray-600">
        Bizotic is a unified workspace for CA, CS, CMA and tax firms. We bring GST compliance,
        invoicing, client management and team operations into a single, modern application — so
        firms stop stitching together spreadsheets, legacy desktop software and WhatsApp groups.
      </p>
      <p className="mt-4 text-gray-600">
        Unlike point tools that solve one slice of the work, Bizotic is one login for the whole
        practice. It is India-native: GST portal integration, GST invoicing and compliance deadlines
        are built in, not bolted on.
      </p>

      <div className="mt-10 rounded-xl border border-gray-200 bg-gray-50 p-6">
        <h2 className="text-lg font-semibold text-gray-900">Talk to us</h2>
        <p className="mt-2 text-sm text-gray-600">
          Want a walkthrough, or pricing for a larger team? We&apos;d love to help.
        </p>
        <a href="mailto:hello@bizotic.in" className="mt-3 inline-block text-sm font-medium text-gray-900 underline">
          hello@bizotic.in
        </a>
      </div>

      <div className="mt-10">
        <Link href="/signup" className="rounded-lg bg-gray-900 px-6 py-3 text-sm font-semibold text-white hover:bg-gray-800">
          Start free trial
        </Link>
      </div>
    </main>
  )
}
