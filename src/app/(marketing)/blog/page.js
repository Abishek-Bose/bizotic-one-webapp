import Link from 'next/link'
import { pageMetadata, breadcrumbJsonLd } from '@/lib/seo'
import JsonLd from '@/components/marketing/JsonLd'
import { getAllPosts, readingTimeMinutes, formatPostDate } from '@/lib/blog'
import { SectionEyebrow } from '@/components/marketing/ui'
import Reveal from '@/components/marketing/motion/Reveal'
import SplitReveal from '@/components/marketing/motion/SplitReveal'

export const metadata = pageMetadata({
  title: 'Blog — Bizotic One',
  description:
    'Guides on GST compliance, invoicing and running a modern Indian accounting & tax practice — from the team building Bizotic One.',
  path: '/blog',
})

export default function BlogIndexPage() {
  const posts = getAllPosts()

  return (
    <main className="bg-char-950 text-cream">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Blog', path: '/blog' },
        ])}
      />

      {/* ── Header ── */}
      <section className="relative overflow-hidden px-4 pt-24 pb-12 text-center sm:px-6 lg:px-8 lg:pt-36 lg:pb-16">
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute -right-[10%] -top-[10%] h-[440px] w-[440px] rounded-full bg-accent/15 blur-[140px]" />
          <div className="absolute -left-[12%] top-[20%] h-[360px] w-[360px] rounded-full bg-accent-2/12 blur-[120px]" />
        </div>
        <Reveal as="p">
          <SectionEyebrow>The Bizotic Blog</SectionEyebrow>
        </Reveal>
        <SplitReveal
          as="h1"
          className="font-display mx-auto mt-6 max-w-3xl text-5xl font-medium leading-[0.95] tracking-tight text-cream lg:text-7xl"
        >
          Guides for the modern practice
        </SplitReveal>
        <Reveal delay={150} as="p" className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-cream-muted">
          Practical writing on GST compliance, invoicing and running an efficient Indian
          accounting &amp; tax firm.
        </Reveal>
      </section>

      {/* ── Post grid ── */}
      <section className="relative px-4 pb-28 sm:px-6 lg:px-8 lg:pb-36">
        <div className="mx-auto grid max-w-5xl gap-6 md:grid-cols-2">
          {posts.map((p, i) => (
            <Reveal key={p.slug} delay={i * 60}>
              <Link
                href={`/blog/${p.slug}`}
                className="group flex h-full flex-col rounded-3xl border border-cream/12 bg-char-900 p-8 transition-all duration-300 hover:-translate-y-1 hover:border-accent/30 hover:bg-char-800"
              >
                <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-cream-muted/80">
                  {p.tags.map((t) => (
                    <span key={t} className="rounded-full border border-cream/12 bg-cream/5 px-3 py-1 font-medium">
                      {t}
                    </span>
                  ))}
                </div>
                <h2 className="font-display text-2xl font-bold leading-tight text-cream transition-colors group-hover:text-accent">
                  {p.title}
                </h2>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-cream-muted">{p.description}</p>
                <div className="mt-6 flex items-center gap-3 text-xs text-cream-muted/80">
                  <time dateTime={p.date}>{formatPostDate(p.date)}</time>
                  <span aria-hidden>·</span>
                  <span>{readingTimeMinutes(p.content)} min read</span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>
    </main>
  )
}
