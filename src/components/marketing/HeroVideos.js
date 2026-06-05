'use client'

// Hero promo reel: plays hero01→hero04 in sequence with a cross-fade, then
// loops. All four are stacked absolutely; only the active one plays and is
// faded in. Videos are muted + playsInline so browsers allow autoplay.

import { useEffect, useRef, useState } from 'react'

const VIDEOS = [
  '/video/hero01.mp4',
  '/video/hero02.mp4',
  '/video/hero03.mp4',
  '/video/hero04.mp4',
]

// `fill` makes the reel cover its positioned parent edge-to-edge (full-bleed
// hero background); otherwise it renders as a self-contained 16:9 card.
export default function HeroVideos({ fill = false }) {
  const [active, setActive] = useState(0)
  const refs = useRef([])

  useEffect(() => {
    const vid = refs.current[active]
    if (!vid) return
    vid.currentTime = 0
    const p = vid.play()
    if (p && p.catch) p.catch(() => {})
    const next = () => setActive((i) => (i + 1) % VIDEOS.length)
    vid.addEventListener('ended', next)
    return () => vid.removeEventListener('ended', next)
  }, [active])

  return (
    <div
      className={
        fill
          ? 'absolute inset-0 h-full w-full overflow-hidden bg-white'
          : 'relative aspect-video w-full overflow-hidden rounded-3xl border border-cream/12 bg-white shadow-2xl shadow-black/40'
      }
    >
      {VIDEOS.map((src, i) => (
        <video
          key={src}
          ref={(el) => (refs.current[i] = el)}
          src={src}
          muted
          playsInline
          // Active + the one queued next get eager preload; the rest stay light.
          preload={i === active || i === (active + 1) % VIDEOS.length ? 'auto' : 'metadata'}
          aria-hidden={i !== active}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
            i === active ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ))}
    </div>
  )
}
