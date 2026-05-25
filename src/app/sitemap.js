import { CITIES, SITE_URL } from '@/lib/seo'

// Next.js sitemap convention — enumerates the public marketing surface.
export default function sitemap() {
  const now = new Date()
  const staticPaths = [
    '', '/pricing', '/features', '/security', '/solutions', '/contact',
    '/gst-deadlines', '/compare/webledger',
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
  return entries
}
