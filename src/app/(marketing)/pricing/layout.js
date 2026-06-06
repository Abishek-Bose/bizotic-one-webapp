import { pageMetadata, breadcrumbJsonLd } from '@/lib/seo'
import JsonLd from '@/components/marketing/JsonLd'

// pricing/page.js is a Client Component and can't export metadata, so the
// route's SEO lives here on the segment layout.
export const metadata = pageMetadata({
  title: 'Pricing — Bizotic One',
  description:
    'Simple, transparent pricing for Indian CA, CS, CMA and tax firms. Start with a 14-day free trial — no credit card required.',
  path: '/pricing',
})

export default function PricingLayout({ children }) {
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Pricing', path: '/pricing' },
        ])}
      />
      {children}
    </>
  )
}
