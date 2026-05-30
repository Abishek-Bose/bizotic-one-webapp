'use client'

import { useEffect, useState } from 'react'
import { Download, X } from 'lucide-react'

const DISMISS_KEY = 'bizotic-install-dismissed-at'
const DISMISS_TTL_DAYS = 14

// Catches the beforeinstallprompt event and renders a tiny non-blocking
// install banner at the bottom of the viewport. When the user clicks
// "Install", we call deferredPrompt.prompt() — the browser then takes over
// with its native install flow.
//
// "Dismiss" remembers the timestamp in localStorage so we don't pester the
// same user every page load. Default TTL is 14 days; after that the banner
// becomes eligible to show again (if the browser still considers the app
// installable).
export default function InstallPrompt() {
  const [event, setEvent] = useState(null)
  const [show, setShow] = useState(false)

  useEffect(() => {
    function checkDismissed() {
      try {
        const raw = window.localStorage.getItem(DISMISS_KEY)
        if (!raw) return false
        const at = parseInt(raw, 10)
        if (!at) return false
        return Date.now() - at < DISMISS_TTL_DAYS * 24 * 60 * 60 * 1000
      } catch {
        return false
      }
    }

    function onBeforeInstall(e) {
      e.preventDefault()
      if (checkDismissed()) return
      setEvent(e)
      setShow(true)
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    // If the app is launched as an installed PWA, the event never fires —
    // hide for that session.
    window.addEventListener('appinstalled', () => setShow(false))

    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall)
  }, [])

  async function install() {
    if (!event) return
    try {
      event.prompt()
      await event.userChoice
    } catch {
      // User cancelled — treat as a dismiss for the session.
    } finally {
      setShow(false)
      setEvent(null)
    }
  }

  function dismiss() {
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now()))
    } catch {}
    setShow(false)
  }

  if (!show) return null

  return (
    <div
      className="fixed inset-x-3 bottom-3 z-50 flex items-center gap-3 rounded-xl border border-(--card-border) bg-(--card-bg) p-3 shadow-lg sm:left-auto sm:right-4 sm:max-w-sm"
      role="region"
      aria-label="Install Bizotic"
    >
      <span className="flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-primary-light text-primary">
        <Download size={18} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-foreground">Install Bizotic</p>
        <p className="truncate text-xs text-(--body-color)">Faster launch, works offline, like a native app.</p>
      </div>
      <button
        type="button"
        onClick={install}
        className="flex-none rounded-md bg-primary px-3 py-1.5 text-sm font-semibold text-white hover:bg-primary-hover"
      >
        Install
      </button>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss install prompt"
        className="flex-none rounded-md p-1 text-(--gray-500) hover:bg-(--light-300) hover:text-foreground"
      >
        <X size={16} />
      </button>
    </div>
  )
}
