import { ogImageResponse, OG_SIZE, OG_CONTENT_TYPE, OG_ALT } from '@/lib/ogImage'
import { SITE_TAGLINE } from '@/lib/seo'

// Default branded OG card for all marketing routes (overridable per-route).
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE
export const alt = OG_ALT

export default function Image() {
  return ogImageResponse({ title: SITE_TAGLINE })
}
