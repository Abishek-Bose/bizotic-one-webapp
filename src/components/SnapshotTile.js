// Reusable coloured KPI tile matching the CRMS reference attendance dashboard.
// Pastel tinted bg, solid-fill icon box, bold value, muted label, percentage chip.

const TONES = {
  green:  { bg: 'bg-[#e8f9e8] dark:bg-green-950/40',  icon: 'bg-[#1ABE17]', chipBg: 'bg-[#1ABE17]/10',  chipText: 'text-[#1ABE17]',  deco: 'bg-[#1ABE17]/15' },
  blue:   { bg: 'bg-[#eaf2fd] dark:bg-blue-950/40',   icon: 'bg-[#2F80ED]', chipBg: 'bg-[#2F80ED]/10',  chipText: 'text-[#2F80ED]',  deco: 'bg-[#2F80ED]/15' },
  red:    { bg: 'bg-[#fde9e9] dark:bg-red-950/40',    icon: 'bg-[#EF1E1E]', chipBg: 'bg-[#EF1E1E]/10',  chipText: 'text-[#EF1E1E]',  deco: 'bg-[#EF1E1E]/15' },
  orange: { bg: 'bg-[#FFF0EB] dark:bg-orange-950/40', icon: 'bg-[#EF5E25]', chipBg: 'bg-[#EF5E25]/10',  chipText: 'text-[#EF5E25]',  deco: 'bg-[#EF5E25]/15' },
  purple: { bg: 'bg-[#f3e6f3] dark:bg-purple-950/40', icon: 'bg-[#800080]', chipBg: 'bg-[#800080]/10',  chipText: 'text-[#800080]',  deco: 'bg-[#800080]/15' },
  amber:  { bg: 'bg-[#fef8e6] dark:bg-amber-950/40',  icon: 'bg-[#f9b801]', chipBg: 'bg-[#f9b801]/10',  chipText: 'text-[#f9b801]',  deco: 'bg-[#f9b801]/15' },
}

export default function SnapshotTile({ label, value, chip, Icon, tone = 'blue', subtitle }) {
  const t = TONES[tone] || TONES.blue
  return (
    <div className={`relative overflow-hidden rounded-xl ${t.bg} p-5 min-h-[130px]`}>
      <span className={`absolute -top-6 -right-6 h-24 w-24 rounded-full ${t.deco} pointer-events-none`} aria-hidden="true" />
      {Icon && (
        <div className={`relative inline-flex h-10 w-10 items-center justify-center rounded-lg ${t.icon} text-white shadow-sm`}>
          <Icon size={18} />
        </div>
      )}
      <p className="relative mt-4 text-3xl font-bold text-slate-900 dark:text-slate-50">{value}</p>
      <div className="relative mt-1 flex items-center justify-between">
        <span className="text-xs text-slate-600 dark:text-slate-300">{label}</span>
        {chip && (
          <span className={`rounded-full ${t.chipBg} ${t.chipText} px-2 py-0.5 text-[10px] font-semibold`}>{chip}</span>
        )}
      </div>
      {subtitle && (
        <p className="relative mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">{subtitle}</p>
      )}
    </div>
  )
}

export { TONES }
