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

const MACBOOK_INSET = { top: '1.03%', left: '9.95%', right: '9.90%', bottom: '5.23%' }
const IPHONE_INSET = { top: '0.77%', left: '2.24%', right: '2.31%', bottom: '0.77%' }

export function MacbookFrame({ src, alt, className = '' }) {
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
        <img
          src={src}
          alt={alt}
          className="block h-full w-full object-cover object-top"
          draggable={false}
          loading="lazy"
        />
      </div>
    </div>
  )
}

export function PhoneFrame({ src, alt, className = '' }) {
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
        <img
          src={src}
          alt={alt}
          className="block h-full w-full object-cover object-top"
          draggable={false}
          loading="lazy"
        />
      </div>
    </div>
  )
}
