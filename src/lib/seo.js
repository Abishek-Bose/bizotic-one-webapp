// Curated city list for geo landing pages + small metadata helpers.
// Canonical production host. Driven by APP_URL in deployed envs; the fallback
// must match the live domain so canonical/OG/sitemap URLs are correct even if
// APP_URL is ever unset.
export const SITE_URL = process.env.APP_URL || 'https://www.bizoticone.in'
export const SITE_NAME = 'Bizotic One'
export const SITE_TAGLINE = 'Run your entire practice in one workspace'
export const SITE_DESCRIPTION =
  'Bizotic One is the unified workspace for CA, CS, CMA and tax firms — GST filings, invoicing, client CRM, tasks and team management in a single app.'

// Default social share image. marketing-dashboard.png is a real product
// screenshot; absolute-resolved against metadataBase by Next.js.
export const OG_IMAGE = {
  url: '/marketing-dashboard.png',
  width: 1200,
  height: 630,
  alt: 'The Bizotic One dashboard',
}

// Builds a complete, self-contained metadata object for a public page:
// canonical URL + Open Graph + Twitter card, all derived from one title +
// description + path. Use this for every indexable marketing page.
export function pageMetadata({ title, description, path = '' }) {
  const url = `${SITE_URL}${path}`
  const desc = description || SITE_DESCRIPTION
  return {
    title,
    description: desc,
    alternates: { canonical: url },
    openGraph: {
      title,
      description: desc,
      url,
      siteName: SITE_NAME,
      type: 'website',
      locale: 'en_IN',
      // og:image / twitter:image are supplied by the opengraph-image.js /
      // twitter-image.js route files (dynamic branded cards) — not set here,
      // to avoid emitting duplicate image tags.
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: desc,
    },
  }
}

// BreadcrumbList structured data — give the trail from Home to the current
// page. `items` is an ordered [{ name, path }] (path relative to SITE_URL).
export function breadcrumbJsonLd(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: `${SITE_URL}${it.path}`,
    })),
  }
}

// BlogPosting structured data for an article. `date` is an ISO date string.
export function articleJsonLd({ title, description, slug, date, author }) {
  const url = `${SITE_URL}/blog/${slug}`
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: title,
    description,
    datePublished: date,
    dateModified: date,
    author: { '@type': 'Organization', name: author || SITE_NAME },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      logo: { '@type': 'ImageObject', url: `${SITE_URL}/logo.png` },
    },
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    image: `${url}/opengraph-image`,
  }
}

// FAQPage structured data — `qas` is [{ q, a }]. Eligible for FAQ rich results.
export function faqJsonLd(qas) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: qas.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  }
}

// SoftwareApplication + AggregateOffer for the pricing page — makes the plan
// price range eligible for price-rich results. Amounts in INR.
export function softwareOfferJsonLd({ lowPrice, highPrice, offerCount }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: SITE_NAME,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web, iOS, Android',
    description: SITE_DESCRIPTION,
    url: `${SITE_URL}/pricing`,
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'INR',
      lowPrice,
      highPrice,
      offerCount,
    },
  }
}

// JSON-LD structured data for the public site. Returns a schema.org @graph
// linking the Organization, WebSite and SoftwareApplication entities so
// search engines can render rich results and a knowledge panel.
export function siteJsonLd() {
  const orgId = `${SITE_URL}/#organization`
  const siteId = `${SITE_URL}/#website`
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': orgId,
        name: SITE_NAME,
        url: SITE_URL,
        logo: `${SITE_URL}/logo.png`,
        description: SITE_DESCRIPTION,
        areaServed: 'IN',
      },
      {
        '@type': 'WebSite',
        '@id': siteId,
        name: SITE_NAME,
        url: SITE_URL,
        publisher: { '@id': orgId },
        inLanguage: 'en-IN',
      },
      {
        '@type': 'SoftwareApplication',
        name: SITE_NAME,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web, iOS, Android',
        description: SITE_DESCRIPTION,
        url: SITE_URL,
        publisher: { '@id': orgId },
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'INR',
          description: '14-day free trial, no credit card required',
        },
      },
    ],
  }
}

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
  return pageMetadata({
    title: `CA practice management software in ${city.name} | Bizotic One`,
    description: `Bizotic One helps CA, CS, CMA and tax firms in ${city.name}, ${city.region} run GST filings, invoicing, client CRM and their team in one workspace. Start a free trial.`,
    path: `/ca-software/${city.slug}`,
  })
}
