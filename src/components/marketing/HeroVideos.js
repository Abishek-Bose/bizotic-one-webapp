'use client'

// Hero promo reel: plays hero01→hero04 in sequence with a cross-fade, then
// loops. All four are stacked absolutely; only the active one plays and is
// faded in. Videos are muted + playsInline so browsers allow autoplay.
//
// Performance / LCP: each clip has a first-frame poster so the hero paints
// instantly without waiting on video bytes. Only the active clip preloads its
// data ('auto'); the rest stay 'none' until they become active — this keeps
// the initial network cost to one ~5 MB clip instead of all four. When the
// user prefers reduced motion we don't autoplay at all and just show the
// poster of the first clip.

import { useEffect, useRef, useState } from 'react'

const VIDEOS = [
  { src: '/video/hero01.mp4', poster: '/video/hero01-poster.jpg' },
  { src: '/video/hero02.mp4', poster: '/video/hero02-poster.jpg' },
  { src: '/video/hero03.mp4', poster: '/video/hero03-poster.jpg' },
  { src: '/video/hero04.mp4', poster: '/video/hero04-poster.jpg' },
]

// `fill` makes the reel cover its positioned parent edge-to-edge (full-bleed
// hero background); otherwise it renders as a self-contained 16:9 card.
export default function HeroVideos({ fill = false }) {
  const [active, setActive] = useState(0)
  const refs = useRef([])

  useEffect(() => {
    // Respect reduced-motion: leave the poster up, don't autoplay or advance.
    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion) return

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
      {VIDEOS.map(({ src, poster }, i) => (
        <video
          key={src}
          ref={(el) => (refs.current[i] = el)}
          src={src}
          poster={poster}
          muted
          playsInline
          // Only the active clip pulls its data; others stay idle until shown.
          preload={i === active ? 'auto' : 'none'}
          aria-hidden={i !== active}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
            i === active ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ))}
    </div>
  )
}
