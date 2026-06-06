import { ImageResponse } from 'next/og'
import React from 'react'

// Shared generator for branded 1200x630 social share images. Used by the
// opengraph-image / twitter-image route files so every shared link gets an
// on-brand card with the page title baked in (instead of a screenshot).

export const OG_SIZE = { width: 1200, height: 630 }
export const OG_CONTENT_TYPE = 'image/png'
export const OG_ALT = 'Bizotic One — the unified workspace for CA, CS, CMA and tax firms'

export function ogImageResponse({ title, eyebrow = 'BIZOTIC ONE' }) {
  const el = React.createElement(
    'div',
    {
      style: {
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '80px',
        background: 'linear-gradient(135deg, #0c1a30 0%, #0078F0 60%, #14B8A6 100%)',
        color: '#ffffff',
        fontFamily: 'sans-serif',
      },
    },
    React.createElement(
      'div',
      { style: { display: 'flex', fontSize: 30, letterSpacing: 8, fontWeight: 700, opacity: 0.85 } },
      eyebrow,
    ),
    React.createElement(
      'div',
      { style: { display: 'flex', fontSize: 76, fontWeight: 800, lineHeight: 1.05, maxWidth: 1000 } },
      title,
    ),
    React.createElement(
      'div',
      { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 28, opacity: 0.92 } },
      React.createElement('div', { style: { display: 'flex' } }, 'bizoticone.in'),
      React.createElement(
        'div',
        {
          style: {
            display: 'flex',
            padding: '12px 26px',
            borderRadius: 999,
            background: 'rgba(255,255,255,0.16)',
            fontWeight: 600,
          },
        },
        '14-day free trial',
      ),
    ),
  )
  return new ImageResponse(el, OG_SIZE)
}
