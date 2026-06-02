// Marketing device-frame primitives. Each frame is a PNG mockup (laptop /
// phone shell with an empty dark screen) plus a real product screenshot
// inset into the screen area via absolute positioning.
//
// Why not use next/image: the frame PNGs render at multiple intrinsic
// widths across the landing page (~600px in the hero, ~720px in the
// showcase, ~280px for the phone). Plain <img> keeps the markup simple
// and lets the browser pick the right intrinsic size from one asset.
//
// Inset percentages were measured from the frame PNGs:
//   MacBook (3910x2236): screen black area is roughly 9.1% inset left/right,
//     3.1% from top, 16.8% from bottom (the keyboard/base takes the bottom).
//   iPhone  (1296x2592): screen is ~3.5% inset L/R, ~2.3% top, ~2.8% bottom.
//
// If a future frame asset is swapped in with different bezels, tune these
// in one place.

const MACBOOK_INSET = { top: '3.1%', left: '9.1%', right: '9.1%', bottom: '16.8%' }
const IPHONE_INSET = { top: '2.3%', left: '3.5%', right: '3.5%', bottom: '2.8%' }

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
