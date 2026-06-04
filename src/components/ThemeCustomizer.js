'use client'

import { useState, useEffect } from 'react'
import { X, RotateCcw, Sun, Moon, Settings, Palette, LayoutGrid, PanelsTopLeft, Check, Pipette } from 'lucide-react'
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
const TOPBAR_SOLID = SIDEBAR_SOLID
const TOPBAR_GRADIENT = SIDEBAR_GRADIENT

// Index 0 is the app's default — matches the CSS tokens in globals.css.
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
const RADII = [
  { key: 'sharp', label: 'Sharp', value: '2px' },
  { key: 'default', label: 'Default', value: '' },
  { key: 'rounded', label: 'Rounded', value: '12px' },
]

const DEFAULTS = {
  layout: 'default',
  sidebarColor: LIGHT_BG,
  sidebarGradient: null,
  topbarColor: LIGHT_BG,
  topbarGradient: null,
  themeColorIdx: 0,
  customAccent: null,
  radius: 'default',
}

// One-click theme presets — each is a full settings object.
const PRESETS = [
  { label: 'Classic', dot: '#14B8A6', settings: { ...DEFAULTS } },
  { label: 'Ocean', dot: '#2F80ED', settings: { ...DEFAULTS, themeColorIdx: 7, sidebarGradient: SIDEBAR_GRADIENT[1].value } },
  { label: 'Forest', dot: '#0E9384', settings: { ...DEFAULTS, themeColorIdx: 4, sidebarGradient: SIDEBAR_GRADIENT[2].value } },
  { label: 'Royal', dot: '#3538CD', settings: { ...DEFAULTS, themeColorIdx: 6, sidebarGradient: SIDEBAR_GRADIENT[6].value } },
  { label: 'Sunset', dot: '#E8850C', settings: { ...DEFAULTS, themeColorIdx: 2, sidebarColor: '#E8850C' } },
  { label: 'Mono', dot: '#1a1a2e', settings: { ...DEFAULTS, themeColorIdx: 6, sidebarColor: '#1a1a2e' } },
]

// ── Color helpers (for the custom accent picker) ──
function hexToRgb(hex) {
  const h = (hex || '').replace('#', '')
  const n = h.length === 3 ? h.split('').map(c => c + c).join('') : h
  const int = parseInt(n || '000000', 16)
  return { r: (int >> 16) & 255, g: (int >> 8) & 255, b: int & 255 }
}
function darkenHex(hex, pct) {
  const { r, g, b } = hexToRgb(hex)
  const f = 1 - pct / 100
  const c = v => Math.max(0, Math.min(255, Math.round(v * f)))
  return `#${[c(r), c(g), c(b)].map(v => v.toString(16).padStart(2, '0')).join('')}`
}

// ── Helper: is this a "default" bg color that CSS cascade already handles? ──
function isDefaultBg(c) {
  return !c || c === LIGHT_BG || c === DARK_BG || c === 'transparent' || c === 'inherit'
}

// ── Apply ONLY custom (non-default) settings to DOM ──
function applyCustomizations(settings) {
  const root = document.documentElement
  const dark = root.classList.contains('dark')

  // Accent — a custom hex wins; otherwise the preset index.
  if (settings.customAccent) {
    const { r, g, b } = hexToRgb(settings.customAccent)
    root.style.setProperty('--primary', settings.customAccent)
    root.style.setProperty('--primary-hover', darkenHex(settings.customAccent, 14))
    root.style.setProperty('--primary-light', `rgba(${r}, ${g}, ${b}, ${dark ? 0.2 : 0.12})`)
    root.style.setProperty('--primary-rgb', `${r}, ${g}, ${b}`)
  } else {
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
  }

  // Sidebar — drive everything through the --sidebar-bg variable (including
  // gradients) so every element that uses var(--sidebar-bg) — the left nav AND
  // the right Team panel — stays in sync and survives React re-renders.
  document.querySelectorAll('[data-sidebar]').forEach(el => { el.style.background = 'var(--sidebar-bg)' })
  if (settings.sidebarGradient) {
    root.style.setProperty('--sidebar-bg', settings.sidebarGradient)
    root.style.setProperty('--sidebar-text', '#ffffff')
    root.style.setProperty('--sidebar-text-dim', 'rgba(255,255,255,0.6)')
  } else if (!isDefaultBg(settings.sidebarColor)) {
    root.style.setProperty('--sidebar-bg', settings.sidebarColor)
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

  // Topbar — same: keep the value in --topbar-bg (gradients included) so the
  // header tracks it through re-renders.
  document.querySelectorAll('[data-topbar]').forEach(el => { el.style.background = 'var(--topbar-bg, var(--card-bg))' })
  if (settings.topbarGradient) {
    root.style.setProperty('--topbar-bg', settings.topbarGradient)
  } else if (!isDefaultBg(settings.topbarColor)) {
    root.style.setProperty('--topbar-bg', settings.topbarColor)
  } else {
    root.style.removeProperty('--topbar-bg')
  }

  // Corner radius
  const rad = RADII.find(r => r.key === settings.radius)
  if (rad && rad.value) root.style.setProperty('--card-radius', rad.value)
  else root.style.removeProperty('--card-radius')

  // Layout
  if (settings.layout && settings.layout !== 'default') {
    window.dispatchEvent(new CustomEvent('theme-layout', { detail: settings.layout }))
  }
}

// ── Reset to solid defaults ──
function clearAllOverrides() {
  const root = document.documentElement
  ;['--primary', '--primary-hover', '--primary-light', '--primary-rgb',
    '--sidebar-bg', '--topbar-bg', '--sidebar-text', '--sidebar-text-dim', '--card-radius',
  ].forEach(p => root.style.removeProperty(p))
  document.querySelectorAll('[data-sidebar]').forEach(el => { el.style.background = 'var(--sidebar-bg)' })
  document.querySelectorAll('[data-topbar]').forEach(el => { el.style.background = 'var(--topbar-bg, var(--card-bg))' })
}

// ── UI Sub-components ──
function LayoutIcon({ type, active }) {
  const stroke = active ? 'var(--primary)' : '#9aa0a6'
  const fill = active ? 'var(--primary-light)' : 'transparent'
  return (
    <svg width="100%" height="46" viewBox="0 0 70 50" fill="none" preserveAspectRatio="xMidYMid meet">
      <rect x="1" y="1" width="68" height="48" rx="5" fill={fill} stroke={stroke} strokeWidth="1.5" />
      {type === 'default' && (<><rect x="1" y="1" width="18" height="48" rx="4" fill="rgba(0,0,0,0.04)" stroke={stroke} strokeWidth="1" /><rect x="3" y="5" width="14" height="2" rx="1" fill={stroke} opacity="0.5" /><rect x="3" y="10" width="14" height="2" rx="1" fill={stroke} opacity="0.35" /><rect x="3" y="14" width="14" height="2" rx="1" fill={stroke} opacity="0.35" /><rect x="19" y="1" width="50" height="8" fill="rgba(0,0,0,0.04)" /></>)}
      {type === 'mini' && (<><rect x="1" y="1" width="10" height="48" rx="4" fill="rgba(0,0,0,0.04)" stroke={stroke} strokeWidth="1" /><rect x="3" y="5" width="6" height="3" rx="1" fill={stroke} opacity="0.4" /><rect x="3" y="11" width="6" height="3" rx="1" fill={stroke} opacity="0.4" /><rect x="3" y="17" width="6" height="3" rx="1" fill={stroke} opacity="0.4" /><rect x="11" y="1" width="58" height="8" fill="rgba(0,0,0,0.04)" /></>)}
      {type === 'hover' && (<><rect x="1" y="1" width="10" height="48" rx="4" fill="rgba(0,0,0,0.04)" stroke={stroke} strokeWidth="1" /><rect x="3" y="5" width="6" height="3" rx="1" fill={stroke} opacity="0.4" /><rect x="3" y="11" width="6" height="3" rx="1" fill={stroke} opacity="0.4" /><rect x="11" y="10" width="16" height="30" rx="2" fill="rgba(0,0,0,0.04)" stroke={stroke} strokeWidth="0.5" strokeDasharray="2 2" /><rect x="11" y="1" width="58" height="8" fill="rgba(0,0,0,0.04)" /></>)}
      {type === 'hidden' && (<><rect x="1" y="1" width="68" height="8" fill="rgba(0,0,0,0.04)" /><rect x="3" y="3" width="6" height="4" rx="1" fill={stroke} opacity="0.4" /></>)}
      {type === 'fullwidth' && (<><rect x="1" y="1" width="68" height="8" fill="rgba(0,0,0,0.04)" /><rect x="1" y="9" width="68" height="8" fill="rgba(0,0,0,0.06)" /><rect x="5" y="11" width="12" height="3" rx="1" fill={stroke} opacity="0.4" /><rect x="20" y="11" width="12" height="3" rx="1" fill={stroke} opacity="0.4" /><rect x="35" y="11" width="12" height="3" rx="1" fill={stroke} opacity="0.4" /></>)}
    </svg>
  )
}

function ColorSwatch({ color, selected, onClick, isGradient }) {
  const isLight = !isGradient && (color === '#ffffff' || color === '#F7F8F9' || color === '#030318' || color === '#0C0C20')
  return (
    <button
      onClick={onClick}
      className="relative flex items-center justify-center transition-transform hover:scale-110"
      style={{ width: 38, height: 38, borderRadius: 10, background: color, border: isLight ? '1px solid var(--card-border)' : '1px solid transparent', cursor: 'pointer', boxShadow: selected ? '0 0 0 2px var(--card-bg), 0 0 0 4px var(--primary)' : 'none' }}
    >
      {selected && (
        <Check size={16} strokeWidth={3} style={{ color: isLight ? 'var(--primary)' : '#fff' }} />
      )}
    </button>
  )
}

function Group({ title, children }) {
  return (
    <div className="mb-5">
      <p className="text-xs font-semibold uppercase tracking-wide mb-2.5" style={{ color: 'var(--gray-500)', letterSpacing: '0.04em' }}>{title}</p>
      {children}
    </div>
  )
}

// Segmented control used for Color Mode and Corners
function Segmented({ options, value, onChange }) {
  return (
    <div className="flex gap-1 p-1 rounded-xl" style={{ background: 'var(--background)' }}>
      {options.map(o => {
        const active = value === o.key
        return (
          <button
            key={o.key}
            onClick={() => onChange(o.key)}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-medium transition-colors"
            style={{ background: active ? 'var(--card-bg)' : 'transparent', color: active ? 'var(--primary)' : 'var(--gray-500)', boxShadow: active ? '0 1px 3px rgba(0,0,0,0.12)' : 'none' }}
          >
            {o.icon}{o.label}
          </button>
        )
      })}
    </div>
  )
}

const TABS = [
  { key: 'appearance', label: 'Appearance', icon: Palette },
  { key: 'layout', label: 'Layout', icon: LayoutGrid },
  { key: 'surfaces', label: 'Surfaces', icon: PanelsTopLeft },
]

// ══════════════════════════════════════════════════
export default function ThemeCustomizer() {
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState('appearance')
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'
  const defBg = isDark ? DARK_BG : LIGHT_BG

  const [s, setS] = useState(DEFAULTS)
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
      const parsed = JSON.parse(saved)
      const merged = { ...DEFAULTS, ...parsed }
      setS(merged)
      setHasCustom(true)
      applyCustomizations(merged)
    } catch {
      localStorage.removeItem(STORAGE_KEY)
    }
  }, [])

  // ── When color mode toggles: re-apply saved settings (dark/light variants) ──
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      try { applyCustomizations(JSON.parse(saved)) } catch {}
    } else {
      clearAllOverrides()
    }
  }, [isDark])

  // Live: every change applies instantly AND persists (auto-save).
  function update(patch) {
    setS(prev => {
      const next = { ...prev, ...patch }
      applyCustomizations(next)
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      return next
    })
    setHasCustom(true)
  }

  function handleReset() {
    setS(DEFAULTS)
    setHasCustom(false)
    localStorage.removeItem(STORAGE_KEY)
    clearAllOverrides()
    window.dispatchEvent(new CustomEvent('theme-layout', { detail: 'default' }))
  }

  const accentActive = s.customAccent || (s.themeColorIdx !== 0 ? THEME_COLORS[s.themeColorIdx]?.primary : THEME_COLORS[0].primary)

  return (
    <>
      {/* Floating Gear Button */}
      <button
        onClick={() => setOpen(true)}
        className="fixed z-50 flex items-center justify-center transition-transform hover:scale-110"
        style={{ bottom: 80, right: 0, width: 48, height: 48, borderRadius: '12px 0 0 12px', background: 'var(--primary)', color: '#fff', border: 'none', cursor: 'pointer', boxShadow: '0 4px 14px rgba(0,0,0,0.25)' }}
        title="Theme Customizer"
      >
        <Settings size={20} className="animate-spin" style={{ animationDuration: '4s' }} />
      </button>

      {open && <div className="fixed inset-0 z-[60]" style={{ background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(2px)' }} onClick={() => setOpen(false)} />}

      <div
        className="fixed top-0 right-0 z-[70] h-full flex flex-col transition-transform duration-300"
        style={{ width: 380, maxWidth: '100vw', transform: open ? 'translateX(0)' : 'translateX(100%)', background: 'var(--card-bg)', boxShadow: open ? '-8px 0 40px rgba(0,0,0,0.25)' : 'none' }}
      >
        {/* Header — tinted with the live accent colour */}
        <div className="flex items-center justify-between px-5 py-4 shrink-0" style={{ background: 'var(--primary)' }}>
          <div className="flex items-center gap-2.5">
            <span className="flex items-center justify-center rounded-lg" style={{ width: 34, height: 34, background: 'rgba(255,255,255,0.18)' }}>
              <Palette size={18} className="text-white" />
            </span>
            <div>
              <p className="text-white font-bold text-[15px] leading-tight">Theme Customizer</p>
              <p className="text-white/75 text-[11px] leading-tight">Personalize your workspace</p>
            </div>
          </div>
          <button onClick={() => setOpen(false)} className="flex items-center justify-center rounded-full transition-colors hover:bg-black/20" style={{ width: 30, height: 30, background: 'rgba(0,0,0,0.18)', color: '#fff' }}>
            <X size={16} />
          </button>
        </div>

        {/* Tab bar */}
        <div className="flex shrink-0 px-3 pt-3 gap-1" style={{ borderBottom: '1px solid var(--card-border)' }}>
          {TABS.map(t => {
            const active = tab === t.key
            const Icon = t.icon
            return (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className="flex-1 flex flex-col items-center gap-1 pb-2.5 pt-1 text-xs font-semibold transition-colors"
                style={{ color: active ? 'var(--primary)' : 'var(--gray-500)', borderBottom: `2px solid ${active ? 'var(--primary)' : 'transparent'}`, marginBottom: -1 }}
              >
                <Icon size={17} />
                {t.label}
              </button>
            )
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'appearance' && (
            <>
              <Group title="Color Mode">
                <Segmented
                  options={[
                    { key: 'light', label: 'Light', icon: <Sun size={15} /> },
                    { key: 'dark', label: 'Dark', icon: <Moon size={15} /> },
                  ]}
                  value={isDark ? 'dark' : 'light'}
                  onChange={k => { if ((k === 'dark') !== isDark) toggleTheme() }}
                />
              </Group>

              <Group title="Presets">
                <div className="grid grid-cols-3 gap-2.5">
                  {PRESETS.map(p => {
                    const active = JSON.stringify({ ...s }) === JSON.stringify({ ...p.settings })
                    return (
                      <button
                        key={p.label}
                        onClick={() => update({ ...p.settings })}
                        className="flex items-center gap-2 px-2.5 py-2 rounded-xl transition-colors"
                        style={{ border: `1.5px solid ${active ? 'var(--primary)' : 'var(--card-border)'}`, background: active ? 'var(--primary-light)' : 'transparent' }}
                      >
                        <span className="shrink-0 rounded-full" style={{ width: 16, height: 16, background: p.settings.sidebarGradient || p.dot, border: '1px solid var(--card-border)' }} />
                        <span className="text-xs font-medium truncate" style={{ color: 'var(--foreground)' }}>{p.label}</span>
                      </button>
                    )
                  })}
                </div>
              </Group>

              <Group title="Accent Color">
                <div className="flex flex-wrap gap-2.5 mb-3">
                  {THEME_COLORS.map((c, i) => (
                    <ColorSwatch key={i} color={c.primary} selected={!s.customAccent && s.themeColorIdx === i} onClick={() => update({ themeColorIdx: i, customAccent: null })} />
                  ))}
                  {/* Custom accent */}
                  <label
                    className="relative flex items-center justify-center cursor-pointer transition-transform hover:scale-110"
                    style={{ width: 38, height: 38, borderRadius: 10, background: s.customAccent || 'conic-gradient(from 0deg, #ef4444, #f59e0b, #10b981, #3b82f6, #8b5cf6, #ef4444)', boxShadow: s.customAccent ? '0 0 0 2px var(--card-bg), 0 0 0 4px var(--primary)' : 'none' }}
                    title="Custom colour"
                  >
                    {s.customAccent ? <Check size={16} strokeWidth={3} className="text-white" /> : <Pipette size={15} className="text-white" />}
                    <input
                      type="color"
                      value={s.customAccent || accentActive || '#14B8A6'}
                      onChange={e => update({ customAccent: e.target.value })}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                  </label>
                </div>
                {s.customAccent && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono px-2 py-1 rounded" style={{ background: 'var(--background)', color: 'var(--foreground)' }}>{s.customAccent.toUpperCase()}</span>
                    <button onClick={() => update({ customAccent: null })} className="text-xs font-medium" style={{ color: 'var(--primary)' }}>Use a preset instead</button>
                  </div>
                )}
              </Group>
            </>
          )}

          {tab === 'layout' && (
            <>
              <Group title="Sidebar Layout">
                <div className="grid grid-cols-3 gap-3">
                  {LAYOUTS.map(l => (
                    <button key={l.key} onClick={() => update({ layout: l.key })} className="flex flex-col items-center gap-1.5 p-1.5 rounded-xl transition-colors" style={{ background: s.layout === l.key ? 'var(--primary-light)' : 'transparent' }}>
                      <LayoutIcon type={l.key} active={s.layout === l.key} />
                      <span className="text-[11px] font-medium" style={{ color: s.layout === l.key ? 'var(--primary)' : 'var(--gray-500)' }}>{l.label}</span>
                    </button>
                  ))}
                </div>
              </Group>

              <Group title="Corners">
                <Segmented
                  options={RADII.map(r => ({ key: r.key, label: r.label }))}
                  value={s.radius}
                  onChange={k => update({ radius: k })}
                />
              </Group>
            </>
          )}

          {tab === 'surfaces' && (
            <>
              <Group title="Sidebar — Solid">
                <div className="flex flex-wrap gap-2.5">
                  {SIDEBAR_SOLID.map((c, i) => { const dc = isDark ? (c.dark || c.value) : c.value; return <ColorSwatch key={i} color={dc} selected={!s.sidebarGradient && s.sidebarColor === dc} onClick={() => update({ sidebarColor: dc, sidebarGradient: null })} /> })}
                </div>
              </Group>
              <Group title="Sidebar — Gradient">
                <div className="flex flex-wrap gap-2.5">
                  {SIDEBAR_GRADIENT.map((c, i) => <ColorSwatch key={i} color={c.value} isGradient selected={s.sidebarGradient === c.value} onClick={() => update({ sidebarGradient: c.value, sidebarColor: defBg })} />)}
                </div>
              </Group>
              <Group title="Top Bar — Solid">
                <div className="flex flex-wrap gap-2.5">
                  {TOPBAR_SOLID.map((c, i) => { const dc = isDark ? (c.dark || c.value) : c.value; return <ColorSwatch key={i} color={dc} selected={!s.topbarGradient && s.topbarColor === dc} onClick={() => update({ topbarColor: dc, topbarGradient: null })} /> })}
                </div>
              </Group>
              <Group title="Top Bar — Gradient">
                <div className="flex flex-wrap gap-2.5">
                  {TOPBAR_GRADIENT.map((c, i) => <ColorSwatch key={i} color={c.value} isGradient selected={s.topbarGradient === c.value} onClick={() => update({ topbarGradient: c.value, topbarColor: defBg })} />)}
                </div>
              </Group>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 flex items-center gap-3 px-5 py-4" style={{ borderTop: '1px solid var(--card-border)' }}>
          <button onClick={handleReset} className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium" style={{ border: '1px solid var(--card-border)', background: 'transparent', color: 'var(--foreground)' }}>
            <RotateCcw size={14} /> Reset
          </button>
          <button onClick={() => setOpen(false)} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white" style={{ background: 'var(--primary)' }}>
            Done
          </button>
        </div>
        <p className="shrink-0 text-center text-[10px] pb-2" style={{ color: 'var(--gray-500)' }}>Changes apply &amp; save instantly{hasCustom ? '' : ' · using defaults'}</p>
      </div>
    </>
  )
}
