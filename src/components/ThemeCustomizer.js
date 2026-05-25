'use client'

import { useState, useEffect } from 'react'
import { X, RotateCcw, Sun, Moon, ChevronUp, ChevronDown, Settings } from 'lucide-react'
import { useTheme } from './ThemeProvider'

// ── Constants ──
const STORAGE_KEY = 'bizotic-theme-v3'
const LIGHT_BG = '#ffffff'
const DARK_BG = '#030318'

// ── Color Palettes ──
const SIDEBAR_SOLID = [
  { label: 'White', value: '#ffffff', dark: '#030318' },
  { label: 'Light', value: '#F7F8F9', dark: '#0C0C20' },
  { label: 'Black', value: '#1a1a2e' },
  { label: 'Red', value: '#C41E07' },
  { label: 'Orange', value: '#E8850C' },
  { label: 'Blue', value: '#1A73E8' },
  { label: 'Indigo', value: '#3538CD' },
]
const SIDEBAR_GRADIENT = [
  { label: 'Purple', value: 'linear-gradient(180deg, #5B2C8E 0%, #8E44AD 100%)' },
  { label: 'Teal-Blue', value: 'linear-gradient(180deg, #0077B6 0%, #00B4D8 100%)' },
  { label: 'Green', value: 'linear-gradient(180deg, #0E9384 0%, #2DD4BF 100%)' },
  { label: 'Slate', value: 'linear-gradient(180deg, #334155 0%, #64748B 100%)' },
  { label: 'Magenta', value: 'linear-gradient(180deg, #9B1DCC 0%, #C026D3 100%)' },
  { label: 'Peach', value: 'linear-gradient(180deg, #FB7185 0%, #FDBA74 100%)' },
  { label: 'Royal', value: 'linear-gradient(180deg, #1E3A8A 0%, #6366F1 100%)' },
]
const TOPBAR_SOLID = [
  { label: 'White', value: '#ffffff', dark: '#030318' },
  { label: 'Light', value: '#F7F8F9', dark: '#0C0C20' },
  { label: 'Black', value: '#1a1a2e' },
  { label: 'Red', value: '#C41E07' },
  { label: 'Orange', value: '#E8850C' },
  { label: 'Blue', value: '#1A73E8' },
  { label: 'Indigo', value: '#3538CD' },
]
const TOPBAR_GRADIENT = [
  { label: 'Purple', value: 'linear-gradient(180deg, #5B2C8E 0%, #8E44AD 100%)' },
  { label: 'Teal-Blue', value: 'linear-gradient(180deg, #0077B6 0%, #00B4D8 100%)' },
  { label: 'Green', value: 'linear-gradient(180deg, #0E9384 0%, #2DD4BF 100%)' },
  { label: 'Slate', value: 'linear-gradient(180deg, #334155 0%, #64748B 100%)' },
  { label: 'Magenta', value: 'linear-gradient(180deg, #9B1DCC 0%, #C026D3 100%)' },
  { label: 'Peach', value: 'linear-gradient(180deg, #FB7185 0%, #FDBA74 100%)' },
  { label: 'Royal', value: 'linear-gradient(180deg, #1E3A8A 0%, #6366F1 100%)' },
]
// Index 0 is the app's default — matches the CSS tokens in globals.css and
// is the brand teal sampled from the logo. The previous default (red) is
// preserved as a preset for users who customised to it.
const THEME_COLORS = [
  { label: 'Brand Teal', primary: '#14B8A6', hover: '#0D9488', light: '#CCFBF1', lightDark: 'rgba(20,184,166,0.14)', rgb: '20, 184, 166' },
  { label: 'Red', primary: '#E41F07', hover: '#c11a06', light: '#fce9e6', lightDark: 'rgba(228,31,7,0.12)', rgb: '228, 31, 7' },
  { label: 'Orange', primary: '#E8850C', hover: '#c77108', light: '#fef3e6', lightDark: 'rgba(232,133,12,0.12)', rgb: '232, 133, 12' },
  { label: 'Burnt', primary: '#EF5E25', hover: '#d44f1d', light: '#fdeee7', lightDark: 'rgba(239,94,37,0.12)', rgb: '239, 94, 37' },
  { label: 'Teal', primary: '#0E9384', hover: '#0b7a6e', light: '#e6f5f3', lightDark: 'rgba(14,147,132,0.12)', rgb: '14, 147, 132' },
  { label: 'Purple', primary: '#800080', hover: '#6a006a', light: '#f3e6f3', lightDark: 'rgba(128,0,128,0.12)', rgb: '128, 0, 128' },
  { label: 'Navy', primary: '#1E3A8A', hover: '#172e6e', light: '#e7ecf5', lightDark: 'rgba(30,58,138,0.12)', rgb: '30, 58, 138' },
  { label: 'Blue', primary: '#2F80ED', hover: '#2972d5', light: '#eaf2fd', lightDark: 'rgba(47,128,237,0.12)', rgb: '47, 128, 237' },
]
const LAYOUTS = [
  { key: 'default', label: 'Default' },
  { key: 'mini', label: 'Mini' },
  { key: 'hover', label: 'Hover View' },
  { key: 'hidden', label: 'Hidden' },
  { key: 'fullwidth', label: 'Full Width' },
]

// ── Helper: is this a "default" bg color that CSS cascade already handles? ──
function isDefaultBg(c) {
  return !c || c === LIGHT_BG || c === DARK_BG || c === 'transparent' || c === 'inherit'
}

// ── Apply ONLY custom (non-default) settings to DOM ──
function applyCustomizations(settings) {
  const root = document.documentElement
  const dark = root.classList.contains('dark')

  // Theme color (only if not the default red)
  const tc = THEME_COLORS[settings.themeColorIdx]
  if (tc && settings.themeColorIdx !== 0) {
    root.style.setProperty('--primary', tc.primary)
    root.style.setProperty('--primary-hover', tc.hover)
    root.style.setProperty('--primary-light', dark ? tc.lightDark : tc.light)
    root.style.setProperty('--primary-rgb', tc.rgb)
  } else {
    root.style.removeProperty('--primary')
    root.style.removeProperty('--primary-hover')
    root.style.removeProperty('--primary-light')
    root.style.removeProperty('--primary-rgb')
  }

  // Sidebar — restore to CSS variable (not empty string, which strips React's inline style)
  document.querySelectorAll('[data-sidebar]').forEach(el => { el.style.background = 'var(--sidebar-bg)' })
  if (settings.sidebarGradient) {
    document.querySelectorAll('[data-sidebar]').forEach(el => {
      el.style.background = settings.sidebarGradient
    })
    root.style.removeProperty('--sidebar-bg')
    root.style.setProperty('--sidebar-text', '#ffffff')
    root.style.setProperty('--sidebar-text-dim', 'rgba(255,255,255,0.6)')
  } else if (!isDefaultBg(settings.sidebarColor)) {
    root.style.setProperty('--sidebar-bg', settings.sidebarColor)
    // Dark text detection
    const needsWhite = settings.sidebarColor !== '#F7F8F9' && settings.sidebarColor !== '#0C0C20'
    if (needsWhite) {
      root.style.setProperty('--sidebar-text', '#ffffff')
      root.style.setProperty('--sidebar-text-dim', 'rgba(255,255,255,0.6)')
    } else {
      root.style.removeProperty('--sidebar-text')
      root.style.removeProperty('--sidebar-text-dim')
    }
  } else {
    root.style.removeProperty('--sidebar-bg')
    root.style.removeProperty('--sidebar-text')
    root.style.removeProperty('--sidebar-text-dim')
  }

  // Topbar — restore to CSS variable (not empty string, which strips React's inline style)
  document.querySelectorAll('[data-topbar]').forEach(el => { el.style.background = 'var(--topbar-bg, var(--card-bg))' })
  if (settings.topbarGradient) {
    document.querySelectorAll('[data-topbar]').forEach(el => {
      el.style.background = settings.topbarGradient
    })
    root.style.removeProperty('--topbar-bg')
  } else if (!isDefaultBg(settings.topbarColor)) {
    root.style.setProperty('--topbar-bg', settings.topbarColor)
  } else {
    root.style.removeProperty('--topbar-bg')
  }

  // Layout
  if (settings.layout && settings.layout !== 'default') {
    window.dispatchEvent(new CustomEvent('theme-layout', { detail: settings.layout }))
  }
}

// ── Reset to solid white defaults ──
function clearAllOverrides() {
  const root = document.documentElement
  ;['--primary', '--primary-hover', '--primary-light', '--primary-rgb',
    '--sidebar-bg', '--topbar-bg', '--sidebar-text', '--sidebar-text-dim'
  ].forEach(p => root.style.removeProperty(p))
  document.querySelectorAll('[data-sidebar]').forEach(el => { el.style.background = 'var(--sidebar-bg)' })
  document.querySelectorAll('[data-topbar]').forEach(el => { el.style.background = 'var(--topbar-bg, var(--card-bg))' })
}

// ── UI Sub-components ──
function LayoutIcon({ type, active }) {
  const stroke = active ? '#1ABE17' : '#333'
  const fill = active ? '#f0fdf4' : '#fafafa'
  const cx = type === 'default' ? 14 : type === 'mini' || type === 'hover' ? 10 : 35
  return (
    <svg width="70" height="50" viewBox="0 0 70 50" fill="none">
      <rect x="1" y="1" width="68" height="48" rx="4" fill={fill} stroke={stroke} strokeWidth="1.5" />
      {type === 'default' && (<><rect x="1" y="1" width="18" height="48" rx="4" fill="#f5f5f5" stroke={stroke} strokeWidth="1" /><rect x="3" y="5" width="14" height="2" rx="1" fill={stroke} opacity="0.4" /><rect x="3" y="10" width="14" height="2" rx="1" fill={stroke} opacity="0.3" /><rect x="3" y="14" width="14" height="2" rx="1" fill={stroke} opacity="0.3" /><rect x="19" y="1" width="50" height="8" fill="#f5f5f5" stroke={stroke} strokeWidth="0.5" /></>)}
      {type === 'mini' && (<><rect x="1" y="1" width="10" height="48" rx="4" fill="#f5f5f5" stroke={stroke} strokeWidth="1" /><rect x="3" y="5" width="6" height="3" rx="1" fill={stroke} opacity="0.3" /><rect x="3" y="11" width="6" height="3" rx="1" fill={stroke} opacity="0.3" /><rect x="3" y="17" width="6" height="3" rx="1" fill={stroke} opacity="0.3" /><rect x="11" y="1" width="58" height="8" fill="#f5f5f5" stroke={stroke} strokeWidth="0.5" /></>)}
      {type === 'hover' && (<><rect x="1" y="1" width="10" height="48" rx="4" fill="#f5f5f5" stroke={stroke} strokeWidth="1" /><rect x="3" y="5" width="6" height="3" rx="1" fill={stroke} opacity="0.3" /><rect x="3" y="11" width="6" height="3" rx="1" fill={stroke} opacity="0.3" /><rect x="11" y="10" width="16" height="30" rx="2" fill="#f5f5f5" stroke={stroke} strokeWidth="0.5" strokeDasharray="2 2" /><rect x="11" y="1" width="58" height="8" fill="#f5f5f5" stroke={stroke} strokeWidth="0.5" /></>)}
      {type === 'hidden' && (<><rect x="1" y="1" width="68" height="8" fill="#f5f5f5" stroke={stroke} strokeWidth="0.5" /><rect x="3" y="3" width="6" height="4" rx="1" fill={stroke} opacity="0.3" /></>)}
      {type === 'fullwidth' && (<><rect x="1" y="1" width="68" height="8" fill="#f5f5f5" stroke={stroke} strokeWidth="0.5" /><rect x="1" y="9" width="68" height="8" fill="#f9f9f9" stroke={stroke} strokeWidth="0.5" /><rect x="5" y="11" width="12" height="3" rx="1" fill={stroke} opacity="0.3" /><rect x="20" y="11" width="12" height="3" rx="1" fill={stroke} opacity="0.3" /><rect x="35" y="11" width="12" height="3" rx="1" fill={stroke} opacity="0.3" /></>)}
      {active && (<><circle cx={cx} cy={30} r="7" fill="#1ABE17" stroke="white" strokeWidth="2" /><path d={`M${cx-3} 30l2 2 4-4`} stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" /></>)}
    </svg>
  )
}

function ColorSwatch({ color, selected, onClick, isGradient }) {
  const isLight = !isGradient && (color === '#ffffff' || color === '#F7F8F9' || color === '#030318' || color === '#0C0C20')
  return (
    <button onClick={onClick} className="relative flex items-center justify-center transition-transform hover:scale-110" style={{ width: 42, height: 42, borderRadius: 8, background: color, border: isLight ? '1px solid #E8E8E8' : '1px solid transparent', cursor: 'pointer' }}>
      {selected && (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="10" fill={isLight && (color === '#ffffff' || color === '#F7F8F9') ? '#1ABE17' : 'rgba(255,255,255,0.4)'} />
          <path d="M8 12l3 3 5-5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </button>
  )
}

function Section({ title, defaultOpen = true, children }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="mx-4 mb-3" style={{ border: '1px solid var(--border-color)', borderRadius: 8 }}>
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between px-4 py-3">
        <span className="font-semibold text-sm" style={{ color: 'var(--foreground)' }}>{title}</span>
        {open ? <ChevronUp size={16} style={{ color: 'var(--gray-500)' }} /> : <ChevronDown size={16} style={{ color: 'var(--gray-500)' }} />}
      </button>
      {open && <div className="px-4 pb-4">{children}</div>}
    </div>
  )
}

// ══════════════════════════════════════════════════
export default function ThemeCustomizer() {
  const [open, setOpen] = useState(false)
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'
  const defBg = isDark ? DARK_BG : LIGHT_BG

  const [layout, setLayout] = useState('default')
  const [sidebarColor, setSidebarColor] = useState(LIGHT_BG)
  const [sidebarGradient, setSidebarGradient] = useState(null)
  const [topbarColor, setTopbarColor] = useState(LIGHT_BG)
  const [topbarGradient, setTopbarGradient] = useState(null)
  const [themeColorIdx, setThemeColorIdx] = useState(0)
  const [hasCustom, setHasCustom] = useState(false)

  // ── Cleanup old storage keys ──
  useEffect(() => {
    localStorage.removeItem('bizotic-customizer')
    localStorage.removeItem('bizotic-customizer-v2')
  }, [])

  // ── On mount: load saved settings and apply if they exist ──
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) return

    try {
      const s = JSON.parse(saved)
      setLayout(s.layout || 'default')
      setSidebarColor(s.sidebarColor || LIGHT_BG)
      setSidebarGradient(s.sidebarGradient || null)
      setTopbarColor(s.topbarColor || LIGHT_BG)
      setTopbarGradient(s.topbarGradient || null)
      setThemeColorIdx(s.themeColorIdx ?? 0)
      setHasCustom(true)
      applyCustomizations(s)
    } catch {
      localStorage.removeItem(STORAGE_KEY)
    }
  }, [])

  // ── When theme toggles: re-apply ONLY if there are custom settings ──
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) {
      // No customizations — clear any lingering inline styles, let CSS cascade work
      clearAllOverrides()
      return
    }

    // Re-apply custom settings (theme colors need updating for dark/light variants)
    try {
      const s = JSON.parse(saved)
      applyCustomizations(s)
    } catch {}
  }, [isDark])

  function handleApply() {
    const settings = { layout, sidebarColor, sidebarGradient, topbarColor, topbarGradient, themeColorIdx }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
    setHasCustom(true)
    applyCustomizations(settings)
    setOpen(false)
  }

  function handleReset() {
    setLayout('default')
    setSidebarColor(defBg)
    setSidebarGradient(null)
    setTopbarColor(defBg)
    setTopbarGradient(null)
    setThemeColorIdx(0)
    setHasCustom(false)
    localStorage.removeItem(STORAGE_KEY)
    clearAllOverrides()
    window.dispatchEvent(new CustomEvent('theme-layout', { detail: 'default' }))
  }

  return (
    <>
      {/* Floating Gear Button */}
      <button
        onClick={() => setOpen(true)}
        className="fixed z-50 flex items-center justify-center transition-transform hover:scale-110"
        style={{ bottom: 80, right: 0, width: 48, height: 48, borderRadius: '8px 0 0 8px', background: 'var(--primary)', color: '#fff', border: 'none', cursor: 'pointer', boxShadow: '0 4px 12px rgba(0,0,0,0.2)' }}
        title="Theme Customizer"
      >
        <Settings size={20} className="animate-spin" style={{ animationDuration: '4s' }} />
      </button>

      {open && <div className="fixed inset-0 z-[60]" style={{ background: 'rgba(0,0,0,0.3)' }} onClick={() => setOpen(false)} />}

      <div
        className="fixed top-0 right-0 z-[70] h-full flex flex-col transition-transform duration-300"
        style={{ width: 360, transform: open ? 'translateX(0)' : 'translateX(100%)', background: 'var(--card-bg)', boxShadow: open ? '-4px 0 24px rgba(0,0,0,0.15)' : 'none' }}
      >
        {/* Header — tracks the live primary color so the customizer reflects
            the active theme, not a hardcoded brand colour. */}
        <div className="flex items-center justify-between px-5 py-4 shrink-0" style={{ background: 'var(--primary)' }}>
          <span className="text-white font-bold text-base">Theme Customizer</span>
          <button onClick={() => setOpen(false)} className="flex items-center justify-center rounded-full" style={{ width: 28, height: 28, background: 'rgba(0,0,0,0.25)', color: '#fff' }}>
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto py-4">
          <Section title="Color Mode">
            <div className="flex gap-3">
              <button onClick={() => { if (isDark) toggleTheme() }} className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium" style={{ border: `2px solid ${!isDark ? 'var(--primary)' : 'var(--border-color)'}`, background: !isDark ? 'var(--primary-light)' : 'transparent', color: 'var(--foreground)' }}>
                <Sun size={15} /> Light {!isDark && <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" fill="#F59E0B" /><path d="M8 12l3 3 5-5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
              </button>
              <button onClick={() => { if (!isDark) toggleTheme() }} className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium" style={{ border: `2px solid ${isDark ? 'var(--primary)' : 'var(--border-color)'}`, background: isDark ? 'var(--primary-light)' : 'transparent', color: 'var(--foreground)' }}>
                <Moon size={15} /> Dark {isDark && <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" fill="#F59E0B" /><path d="M8 12l3 3 5-5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
              </button>
            </div>
          </Section>

          <Section title="Select Layouts">
            <div className="grid grid-cols-3 gap-3">
              {LAYOUTS.map(l => (
                <button key={l.key} onClick={() => setLayout(l.key)} className="flex flex-col items-center gap-1.5">
                  <LayoutIcon type={l.key} active={layout === l.key} />
                  <span className="text-xs font-medium" style={{ color: layout === l.key ? 'var(--primary)' : 'var(--gray-500)' }}>{l.label}</span>
                </button>
              ))}
            </div>
          </Section>

          <Section title="Sidebar Color">
            <p className="text-xs font-semibold mb-2" style={{ color: 'var(--foreground)' }}>Solid Colors</p>
            <div className="flex flex-wrap gap-2 mb-4">
              {SIDEBAR_SOLID.map((c, i) => { const dc = isDark ? (c.dark || c.value) : c.value; return <ColorSwatch key={i} color={dc} selected={!sidebarGradient && sidebarColor === dc} onClick={() => { setSidebarColor(dc); setSidebarGradient(null) }} /> })}
            </div>
            <p className="text-xs font-semibold mb-2" style={{ color: 'var(--foreground)' }}>Gradient Colors</p>
            <div className="flex flex-wrap gap-2">
              {SIDEBAR_GRADIENT.map((c, i) => <ColorSwatch key={i} color={c.value} isGradient selected={sidebarGradient === c.value} onClick={() => { setSidebarGradient(c.value); setSidebarColor(defBg) }} />)}
            </div>
          </Section>

          <Section title="Top Bar Color">
            <p className="text-xs font-semibold mb-2" style={{ color: 'var(--foreground)' }}>Solid Colors</p>
            <div className="flex flex-wrap gap-2 mb-4">
              {TOPBAR_SOLID.map((c, i) => { const dc = isDark ? (c.dark || c.value) : c.value; return <ColorSwatch key={i} color={dc} selected={!topbarGradient && topbarColor === dc} onClick={() => { setTopbarColor(dc); setTopbarGradient(null) }} /> })}
            </div>
            <p className="text-xs font-semibold mb-2" style={{ color: 'var(--foreground)' }}>Gradient Colors</p>
            <div className="flex flex-wrap gap-2">
              {TOPBAR_GRADIENT.map((c, i) => <ColorSwatch key={i} color={c.value} isGradient selected={topbarGradient === c.value} onClick={() => { setTopbarGradient(c.value); setTopbarColor(defBg) }} />)}
            </div>
          </Section>

          <Section title="Theme Colors">
            <div className="flex flex-wrap gap-2">
              {THEME_COLORS.map((c, i) => <ColorSwatch key={i} color={c.primary} selected={themeColorIdx === i} onClick={() => setThemeColorIdx(i)} />)}
            </div>
          </Section>
        </div>

        {/* Footer */}
        <div className="shrink-0 flex items-center gap-3 px-5 py-4" style={{ borderTop: '1px solid var(--border-color)' }}>
          <button onClick={handleReset} className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium" style={{ border: '1px solid var(--border-color)', background: 'transparent', color: 'var(--foreground)' }}>
            <RotateCcw size={14} /> Reset
          </button>
          <button onClick={handleApply} className="flex-1 py-2.5 rounded-lg text-sm font-semibold text-white" style={{ background: 'var(--primary)' }}>
            Apply
          </button>
        </div>
      </div>
    </>
  )
}
