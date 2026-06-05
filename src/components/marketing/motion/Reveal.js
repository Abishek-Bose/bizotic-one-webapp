'use client'

import { useEffect, useRef } from 'react'

// IntersectionObserver-driven scroll reveal. Adds `is-visible` once the element
// enters view; the actual transition lives in the `.reveal` CSS class.
// Props: { children, className='', delay=0, as='div' }
export default function Reveal({ children, className = '', delay = 0, as: Tag = 'div' }) {
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setTimeout(() => el.classList.add('is-visible'), delay)
            observer.unobserve(el)
          }
        })
      },
      { threshold: 0.15, rootMargin: '0px 0px -10% 0px' }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [delay])

  const Element = Tag
  return (
    <Element ref={ref} className={`reveal ${className}`}>
      {children}
    </Element>
  )
}
