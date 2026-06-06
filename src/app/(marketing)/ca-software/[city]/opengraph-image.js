import { ogImageResponse, OG_SIZE, OG_CONTENT_TYPE } from '@/lib/ogImage'
import { CITIES, getCity } from '@/lib/seo'

// Per-city branded OG card — title carries the city name.
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE
export const alt = 'CA practice management software — Bizotic One'

export function generateStaticParams() {
  return CITIES.map((c) => ({ city: c.slug }))
}

export default async function Image({ params }) {
  const { city: slug } = await params
  const city = getCity(slug)
  return ogImageResponse({
    title: city
      ? `CA practice management software in ${city.name}`
      : 'CA practice management software',
  })
}
