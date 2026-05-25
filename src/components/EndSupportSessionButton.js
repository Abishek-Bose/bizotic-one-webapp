'use client'

import { useState } from 'react'

// Standalone button used by the /platform layout fallback when the operator
// landed on the console while in a support session. The full banner lives in
// SupportSessionBanner; this is the bare CTA.
export default function EndSupportSessionButton() {
  const [ending, setEnding] = useState(false)
  async function end() {
    if (ending) return
    setEnding(true)
    try {
      const res = await fetch('/api/platform/view-as/end', { method: 'POST' })
      const data = await res.json().catch(() => ({}))
      window.location.href = data?.redirect || '/platform/customers'
    } catch {
      setEnding(false)
    }
  }
  return (
    <button
      type="button"
      onClick={end}
      disabled={ending}
      style={{
        background: '#dc2626', color: 'white', border: 'none',
        padding: '10px 18px', borderRadius: 6, fontWeight: 600, fontSize: 14,
        cursor: ending ? 'wait' : 'pointer',
      }}
    >
      {ending ? 'Ending…' : 'End support session'}
    </button>
  )
}
