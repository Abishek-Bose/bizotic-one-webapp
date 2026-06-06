import { notFound } from 'next/navigation'
import { CITIES, getCity, cityMetadata, breadcrumbJsonLd } from '@/lib/seo'
import JsonLd from '@/components/marketing/JsonLd'
import { SectionEyebrow, CheckList, GradientCTA } from '@/components/marketing/ui'
import Reveal from '@/components/marketing/motion/Reveal'
import SplitReveal from '@/components/marketing/motion/SplitReveal'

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
    <main className="bg-char-950 text-cream">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: `CA software in ${city.name}`, path: `/ca-software/${city.slug}` },
        ])}
      />
      {/* ── HERO ── */}
      <section className="relative overflow-hidden px-4 pt-24 pb-20 sm:px-6 lg:px-8 lg:pt-36 lg:pb-28">
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute -right-[10%] -top-[10%] h-[560px] w-[560px] rounded-full bg-accent/15 blur-[140px]" />
          <div className="absolute -left-[12%] top-[24%] h-[440px] w-[440px] rounded-full bg-accent-2/12 blur-[120px]" />
          <div className="absolute inset-0 opacity-[0.04] [background-image:radial-gradient(#0c1a30_1px,transparent_1px)] [background-size:40px_40px]" />
        </div>
        <span className="watermark pointer-events-none absolute -top-6 right-0 hidden text-[16vw] font-display text-cream/[0.03] lg:block">
          {city.name}
        </span>
        <div className="mx-auto max-w-4xl text-center">
          <Reveal as="p">
            <SectionEyebrow>{city.region}</SectionEyebrow>
          </Reveal>
          <SplitReveal
            as="h1"
            className="font-display mx-auto mt-6 max-w-3xl text-4xl font-medium leading-[0.95] tracking-tight text-cream md:text-6xl"
          >
            CA practice management software in {city.name}
          </SplitReveal>
          <Reveal
            delay={150}
            as="p"
            className="mx-auto mt-8 max-w-2xl text-lg leading-relaxed text-cream-muted"
          >
            Firms across {city.name} run GST, invoicing, their client CRM and team operations on Bizotic One —
            one workspace instead of spreadsheets, desktop tools and WhatsApp groups.
          </Reveal>
        </div>
      </section>

      {/* ── BUILT FOR <CITY> ── */}
      <section className="relative mx-auto max-w-5xl px-4 pb-24 sm:px-6 lg:px-8 lg:pb-32">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2.5rem] border border-cream/12 bg-char-900 p-8 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.6)] md:p-12">
            <div className="pointer-events-none absolute inset-0 bg-linear-to-br from-accent/10 via-transparent to-accent-2/10" />
            <div className="relative z-10">
              <SplitReveal
                as="h2"
                className="font-display mb-8 text-2xl font-bold tracking-tight text-cream md:text-3xl"
              >
                Built for {city.name} practices
              </SplitReveal>
              <CheckList items={POINTS} />
            </div>
          </div>
        </Reveal>
      </section>

      {/* ── FINAL CTA ── */}
      <GradientCTA
        title={`Modernise your ${city.name} practice`}
        subtitle="Start a 14-day free trial — no credit card required."
        primary={{ href: '/signup', label: 'Start free trial' }}
        secondary={{ demo: true, label: 'Book a demo' }}
      />
    </main>
  )
}
