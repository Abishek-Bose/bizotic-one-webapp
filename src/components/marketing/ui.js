import Link from 'next/link'
import { BookDemoButton } from '@/components/marketing/BookDemoModal'
import * as LucideIcons from 'lucide-react'

// Map existing icon names to Lucide icons
const ICON_MAP = {
  book: 'BookOpen',
  briefcase: 'Briefcase',
  shield: 'ShieldCheck',
  chart: 'BarChart3',
  receipt: 'Receipt',
  users: 'Users',
  calendar: 'CalendarDays',
  clock: 'Clock',
  chat: 'MessageSquare',
  grid: 'LayoutGrid',
  plug: 'Zap',
  lock: 'Lock',
  key: 'Key',
  cloud: 'Cloud',
  doc: 'FileText',
  refresh: 'RefreshCw',
  bell: 'Bell',
  sparkles: 'Sparkles',
  heart: 'Heart',
  globe: 'Globe',
  mail: 'Mail',
  phone: 'Phone',
  pin: 'MapPin',
}

export function Icon({ name, small = false, className = "" }) {
  const lucideName = ICON_MAP[name] || 'Sparkles'
  const LucideIcon = LucideIcons[lucideName]
  const size = small ? 20 : 24
  
  if (!LucideIcon) return null

  return (
    <LucideIcon 
      size={size} 
      strokeWidth={2} 
      className={className}
      aria-hidden="true" 
    />
  )
}

export function SectionEyebrow({ children }) {
  return (
    <span className="font-label inline-flex items-center text-xs font-medium uppercase tracking-[0.35em] text-accent">
      {children}
    </span>
  )
}

export function CheckList({ items }) {
  return (
    <ul className="space-y-5">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-4 text-cream-muted">
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-accent/30 bg-accent/10 text-[10px] font-bold text-accent">
            ✓
          </span>
          <span className="text-sm leading-relaxed">{item}</span>
        </li>
      ))}
    </ul>
  )
}

// A lightweight browser-chrome skeleton used as a product screenshot stand-in.
export function BrowserMock({ widths = ['33%', '100%', '83%', '100%'] }) {
  return (
    <div className="flex aspect-16/10 w-full flex-col overflow-hidden rounded-xl border border-cream/12 bg-char-800 shadow-2xl shadow-black/40">
      <div className="flex items-center gap-2 border-b border-cream/12 bg-char-700 px-4 py-3">
        <span className="h-3 w-3 rounded-full bg-red-400/80" />
        <span className="h-3 w-3 rounded-full bg-amber-400/80" />
        <span className="h-3 w-3 rounded-full bg-emerald-400/80" />
      </div>
      <div className="flex flex-1 flex-col gap-4 bg-char-900 p-6">
        <div className="h-8 rounded bg-cream/12" style={{ width: widths[0] }} />
        {widths.slice(1).map((w, i) => (
          <div key={i} className="h-4 rounded bg-cream/[0.06]" style={{ width: w }} />
        ))}
      </div>
    </div>
  )
}

export function GradientCTA({ title, subtitle, primary, secondary }) {
  return (
    <section className="relative overflow-hidden bg-char-950 py-32">
      <div className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/15 blur-[120px]" />
      <div className="mx-auto max-w-6xl px-4 text-center">
        <div className="relative overflow-hidden rounded-[3rem] border border-cream/12 bg-char-900 p-12 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.6)] md:p-24">
          {/* blue -> teal accent wash */}
          <div className="pointer-events-none absolute inset-0 bg-linear-to-br from-accent/20 via-transparent to-accent-2/20" />
          <div className="absolute inset-0 opacity-[0.06] [background-image:radial-gradient(#0c1a30_1px,transparent_1px)] [background-size:24px_24px]" />
          <div className="relative z-10">
            <h2 className={`font-display text-4xl font-medium tracking-tight text-cream md:text-6xl`}>{title}</h2>
            {subtitle && <p className="mx-auto mt-6 max-w-2xl text-lg text-cream-muted md:text-xl">{subtitle}</p>}
            <div className="mt-12 flex flex-wrap justify-center gap-6">
              {primary.demo ? (
                <BookDemoButton className="rounded-full bg-linear-to-r from-accent to-accent-2 px-10 py-5 text-base font-bold text-white shadow-xl shadow-black/40 transition-all hover:scale-105 active:scale-95">
                  {primary.label}
                </BookDemoButton>
              ) : (
                <Link
                  href={primary.href}
                  className="rounded-full bg-linear-to-r from-accent to-accent-2 px-10 py-5 text-base font-bold text-white shadow-xl shadow-black/40 transition-all hover:scale-105 active:scale-95"
                >
                  {primary.label}
                </Link>
              )}
              {secondary && (
                secondary.demo ? (
                  <BookDemoButton className="rounded-full border border-cream/25 bg-cream/5 px-10 py-5 text-base font-bold text-cream backdrop-blur-sm transition-all hover:bg-cream/10 hover:scale-105 active:scale-95">
                    {secondary.label}
                  </BookDemoButton>
                ) : (
                  <Link
                    href={secondary.href}
                    className="rounded-full border border-cream/25 bg-cream/5 px-10 py-5 text-base font-bold text-cream backdrop-blur-sm transition-all hover:bg-cream/10 hover:scale-105 active:scale-95"
                  >
                    {secondary.label}
                  </Link>
                )
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
