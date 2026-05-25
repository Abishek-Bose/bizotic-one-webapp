import { notFound } from 'next/navigation'
import { CITIES, getCity, cityMetadata } from '@/lib/seo'
import { SectionEyebrow, CheckList, GradientCTA } from '@/components/marketing/ui'

const display = 'font-[family-name:var(--font-sora)]'

export function generateStaticParams() {
  return CITIES.map((c) => ({ city: c.slug }))
}

export async function generateMetadata({ params }) {
  const { city: slug } = await params
  const city = getCity(slug)
  if (!city) return {}
  return cityMetadata(city)
}

const POINTS = [
  'Portal-connected GST filings, returns & notices',
  'Multi-firm GST invoicing & billing',
  'Client CRM with DSC & deadline tracking',
  'Attendance, leave & daily reports for your team',
  'A secure client portal under your firm’s name',
]

export default async function CityPage({ params }) {
  const { city: slug } = await params
  const city = getCity(slug)
  if (!city) notFound()

  return (
    <main>
      <section className="px-4 pt-16 pb-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl text-center">
          <SectionEyebrow>{city.region}</SectionEyebrow>
          <h1 className={`${display} mx-auto mt-4 max-w-3xl text-4xl font-bold tracking-tight md:text-5xl`}>
            CA practice management software in {city.name}
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-slate-500">
            Firms across {city.name} run GST, invoicing, their client CRM and team operations on Bizotic One —
            one workspace instead of spreadsheets, desktop tools and WhatsApp groups.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-12 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-100 bg-white p-8 shadow-sm md:p-12">
          <h2 className={`${display} mb-6 text-2xl font-bold`}>Built for {city.name} practices</h2>
          <CheckList items={POINTS} />
        </div>
      </section>

      <GradientCTA
        title={`Modernise your ${city.name} practice`}
        subtitle="Start a 14-day free trial — no credit card required."
        primary={{ href: '/signup', label: 'Start free trial' }}
        secondary={{ demo: true, label: 'Book a demo' }}
      />
    </main>
  )
}
