import { pageMetadata, breadcrumbJsonLd } from '@/lib/seo'
import JsonLd from '@/components/marketing/JsonLd'

// contact/page.js is a Client Component and can't export metadata, so the
// route's SEO lives here on the segment layout.
export const metadata = pageMetadata({
  title: 'Contact & Demo — Bizotic One',
  description:
    'Book a personalized walkthrough of Bizotic One or get in touch with our team. See GST, invoicing, CRM and team management in one workspace.',
  path: '/contact',
})

export default function ContactLayout({ children }) {
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Contact', path: '/contact' },
        ])}
      />
      {children}
    </>
  )
}
