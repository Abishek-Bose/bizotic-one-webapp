import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  getAllPosts,
  getPostBySlug,
  renderMarkdown,
  readingTimeMinutes,
  formatPostDate,
} from '@/lib/blog'
import { pageMetadata, breadcrumbJsonLd, articleJsonLd } from '@/lib/seo'
import JsonLd from '@/components/marketing/JsonLd'
import { GradientCTA } from '@/components/marketing/ui'

export function generateStaticParams() {
  return getAllPosts().map((p) => ({ slug: p.slug }))
}

export async function generateMetadata({ params }) {
  const { slug } = await params
  const post = getPostBySlug(slug)
  if (!post) return {}
  return pageMetadata({
    title: `${post.title} — Bizotic One`,
    description: post.description,
    path: `/blog/${post.slug}`,
  })
}

export default async function BlogPostPage({ params }) {
  const { slug } = await params
  const post = getPostBySlug(slug)
  if (!post) notFound()

  const html = renderMarkdown(post.content)

  return (
    <main className="bg-char-950 text-cream">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Blog', path: '/blog' },
          { name: post.title, path: `/blog/${post.slug}` },
        ])}
      />
      <JsonLd
        data={articleJsonLd({
          title: post.title,
          description: post.description,
          slug: post.slug,
          date: post.date,
          author: post.author,
        })}
      />

      <article className="relative px-4 pt-24 pb-20 sm:px-6 lg:px-8 lg:pt-36">
        <div className="mx-auto max-w-3xl">
          <Link href="/blog" className="text-sm font-medium text-cream-muted transition-colors hover:text-accent">
            ← Back to blog
          </Link>

          <div className="mt-6 flex flex-wrap items-center gap-2 text-xs text-cream-muted/80">
            {post.tags.map((t) => (
              <span key={t} className="rounded-full border border-cream/12 bg-cream/5 px-3 py-1 font-medium">
                {t}
              </span>
            ))}
          </div>

          <h1 className="font-display mt-5 text-4xl font-medium leading-[1.02] tracking-tight text-cream lg:text-5xl">
            {post.title}
          </h1>

          <div className="mt-5 flex items-center gap-3 text-sm text-cream-muted/80">
            <span>{post.author}</span>
            <span aria-hidden>·</span>
            <time dateTime={post.date}>{formatPostDate(post.date)}</time>
            <span aria-hidden>·</span>
            <span>{readingTimeMinutes(post.content)} min read</span>
          </div>

          <div
            className="blog-prose mt-12"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </div>
      </article>

      <GradientCTA
        title="Run your whole practice in one place"
        subtitle="Start your 14-day free trial — GST, billing, clients and team behind a single login."
        primary={{ href: '/signup', label: 'Start free trial' }}
        secondary={{ href: '/features', label: 'Explore features' }}
      />
    </main>
  )
}
