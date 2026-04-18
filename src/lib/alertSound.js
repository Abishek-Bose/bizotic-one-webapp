// Short alerting beep via Web Audio API so we don't need a static MP3.
export function playAlertSound() {
  try {
    const Ctx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)
    if (!Ctx) return
    const ctx = new Ctx()
    const now = ctx.currentTime
    const tones = [
      { freq: 880, start: now, dur: 0.18 },
      { freq: 660, start: now + 0.22, dur: 0.18 },
      { freq: 880, start: now + 0.44, dur: 0.25 },
    ]
    tones.forEach(({ freq, start, dur }) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0, start)
      gain.gain.linearRampToValueAtTime(0.25, start + 0.02)
      gain.gain.linearRampToValueAtTime(0, start + dur)
      osc.connect(gain).connect(ctx.destination)
      osc.start(start)
      osc.stop(start + dur + 0.05)
    })
    setTimeout(() => { try { ctx.close() } catch {} }, 1200)
  } catch { /* ignore */ }
}

export function requestNotificationPermission() {
  if (typeof Notification === 'undefined') return
  if (Notification.permission === 'default') {
    Notification.requestPermission().catch(() => {})
  }
}

export function showBrowserNotification(title, body, tag) {
  if (typeof Notification === 'undefined') return
  if (Notification.permission !== 'granted') return
  try {
    new Notification(title, { body, tag })
  } catch { /* ignore */ }
}
