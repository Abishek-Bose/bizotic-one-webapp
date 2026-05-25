// Curated city list for geo landing pages + small metadata helpers.
export const SITE_URL = process.env.APP_URL || 'https://bizotic.in'

export const CITIES = [
  { slug: 'mumbai', name: 'Mumbai', region: 'Maharashtra' },
  { slug: 'delhi', name: 'Delhi', region: 'Delhi NCR' },
  { slug: 'bengaluru', name: 'Bengaluru', region: 'Karnataka' },
  { slug: 'chennai', name: 'Chennai', region: 'Tamil Nadu' },
  { slug: 'hyderabad', name: 'Hyderabad', region: 'Telangana' },
  { slug: 'pune', name: 'Pune', region: 'Maharashtra' },
  { slug: 'ahmedabad', name: 'Ahmedabad', region: 'Gujarat' },
  { slug: 'kolkata', name: 'Kolkata', region: 'West Bengal' },
]

export function getCity(slug) {
  return CITIES.find((c) => c.slug === slug) || null
}

export function cityMetadata(city) {
  const title = `CA practice management software in ${city.name} | Bizotic One`
  const description = `Bizotic One helps CA, CS, CMA and tax firms in ${city.name}, ${city.region} run GST filings, invoicing, client CRM and their team in one workspace. Start a free trial.`
  const url = `${SITE_URL}/ca-software/${city.slug}`
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: 'website' },
  }
}
