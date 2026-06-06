import { CITIES, SITE_URL } from '@/lib/seo'
import { getAllPosts } from '@/lib/blog'

// Next.js sitemap convention — enumerates the public marketing surface.
export default function sitemap() {
  const now = new Date()
  const staticPaths = [
    '', '/pricing', '/features', '/security', '/solutions', '/contact',
    '/gst-deadlines', '/compare/webledger', '/blog',
  ]
  const entries = staticPaths.map((p) => ({
    url: `${SITE_URL}${p}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: p === '' ? 1 : 0.7,
  }))
  for (const c of CITIES) {
    entries.push({
      url: `${SITE_URL}/ca-software/${c.slug}`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.6,
    })
  }
  for (const post of getAllPosts()) {
    entries.push({
      url: `${SITE_URL}/blog/${post.slug}`,
      lastModified: new Date(post.date),
      changeFrequency: 'monthly',
      priority: 0.6,
    })
  }
  return entries
}
