// Marketing device-frame primitives. Each frame is a PNG mockup (laptop /
// phone shell with an empty dark screen) plus a real product screenshot
// inset into the screen area via absolute positioning.
//
// Why not use next/image: the frame PNGs render at multiple intrinsic
// widths across the landing page (~600px in the hero, ~720px in the
// showcase, ~280px for the phone). Plain <img> keeps the markup simple
// and lets the browser pick the right intrinsic size from one asset.
//
// Inset percentages were pixel-measured from the frame PNGs (sharp, walking
// near-black pixels with alpha > 200):
//   MacBook (3910x2236): screen bbox px { minX:389, maxX:3522, minY:23, maxY:2118 }
//     → top: 1.03%, left: 9.95%, right: 9.90%, bottom: 5.23%
//   iPhone  (1296x2592): screen bbox px { minX:29,  maxX:1265, minY:20, maxY:2571 }
//     → top: 0.77%, left: 2.24%, right: 2.31%, bottom: 0.77%
//
// If a future frame asset is swapped in with different bezels, tune these
// in one place.

import Image from 'next/image'
import ScrollScreen from '@/components/marketing/motion/ScrollScreen'

const MACBOOK_INSET = { top: '1.03%', left: '9.95%', right: '9.90%', bottom: '5.23%' }
const IPHONE_INSET = { top: '0.77%', left: '2.24%', right: '2.31%', bottom: '0.77%' }

// Static, top-aligned screenshot — the default fill for a device screen.
// next/image `fill` (the parent screen rects are all positioned + clipped)
// gives automatic AVIF/WebP + lazy loading for these heavy product shots.
function StaticScreen({ src, alt }) {
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes="(max-width: 768px) 100vw, 760px"
      className="object-cover object-top"
      draggable={false}
    />
  )
}

// Pass `scroll` to make the screenshot scrub/pan within the screen as the
// frame moves through the viewport (the cinematic reference's image scrub).
export function MacbookFrame({ src, alt, className = '', scroll = false }) {
  return (
    <div className={`relative w-full ${className}`}>
      <img
        src="/macbook-frame.png"
        alt=""
        aria-hidden
        className="block w-full select-none"
        draggable={false}
      />
      <div
        className="absolute overflow-hidden bg-slate-900"
        style={MACBOOK_INSET}
      >
        {scroll ? <ScrollScreen src={src} alt={alt} /> : <StaticScreen src={src} alt={alt} />}
      </div>
    </div>
  )
}

export function PhoneFrame({ src, alt, className = '', scroll = false }) {
  return (
    <div className={`relative w-full ${className}`}>
      <img
        src="/iphone-frame.png"
        alt=""
        aria-hidden
        className="block w-full select-none"
        draggable={false}
      />
      <div
        // Phone screen has noticeable rounded corners — match them so the
        // screenshot doesn't bleed past the bezel curve.
        className="absolute overflow-hidden rounded-[8%] bg-slate-900"
        style={IPHONE_INSET}
      >
        {scroll ? <ScrollScreen src={src} alt={alt} overscan={55} /> : <StaticScreen src={src} alt={alt} />}
      </div>
    </div>
  )
}

// ── Multi-device showcase ───────────────────────────────────────────────────
// /imac_mockup.png (Freepik, by rawpixel.com) is a 4-device composite (desktop
// monitor + tablet + phone + laptop) whose SCREENS and background are
// TRANSPARENT cutouts. So unlike the frames above, the product screenshots are
// layered BEHIND the PNG and show through each screen; the opaque bezels cover
// everything else. Attribution required by the Freepik free license — see the
// credit in the marketing footer (or upgrade to Freepik Premium to remove).
//
// Screen rects below were measured from the PNG (3250x1629): the three smaller
// screens via connected transparent regions, the monitor via center-line scans
// from a known in-screen point (its bezel isn't a closed loop). Front devices
// (tablet/laptop/phone) are listed AFTER the monitor so they layer on top of it
// where they overlap.
const SHOWCASE_SCREENS = [
  { key: 'monitor', src: '/marketing-dashboard.png',
    style: { top: '5.95%', left: '18.55%', width: '51.05%', height: '61.51%' } },
  { key: 'laptop', src: '/marketing-billing.png',
    style: { top: '48.86%', left: '58.22%', width: '36.12%', height: '45.18%' } },
  { key: 'tablet', src: '/marketing-portal-login.png',
    style: { top: '42.11%', left: '7.82%', width: '19.29%', height: '51.50%' } },
  { key: 'phone', src: '/marketing-mobile-dashboard.png',
    style: { top: '66.79%', left: '0.89%', width: '7.11%', height: '30.94%' } },
]

export function DeviceShowcase({ className = '' }) {
  return (
    <div className={`relative w-full ${className}`} style={{ aspectRatio: '3250 / 1629' }}>
      {SHOWCASE_SCREENS.map((s) => (
        <div key={s.key} className="absolute overflow-hidden" style={s.style}>
          {s.scroll ? (
            <ScrollScreen src={s.src} alt="Bizotic One product screen" />
          ) : (
            <StaticScreen src={s.src} alt="Bizotic One product screen" />
          )}
        </div>
      ))}
      <img
        src="/imac_mockup.png"
        alt="Bizotic One shown across desktop, laptop, tablet and phone"
        className="pointer-events-none absolute inset-0 h-full w-full select-none"
        draggable={false}
      />
    </div>
  )
}
