import { ogImageResponse, OG_SIZE, OG_CONTENT_TYPE, OG_ALT } from '@/lib/ogImage'
import { SITE_TAGLINE } from '@/lib/seo'

// Mirror of the OG card for Twitter/X so twitter:image is explicit.
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE
export const alt = OG_ALT

export default function Image() {
  return ogImageResponse({ title: SITE_TAGLINE })
}
