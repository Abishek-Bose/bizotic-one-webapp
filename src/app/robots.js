import { SITE_URL } from '@/lib/seo'

// Next.js robots convention — allow public marketing pages, disallow the
// authenticated app, portal and API surfaces.
export default function robots() {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin', '/bdm', '/leader', '/member', '/app', '/portal', '/api', '/onboarding'],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}
