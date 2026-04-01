export default function StatsCard({ label, value, subtitle }) {
  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3 sm:p-4 lg:p-5">
      <p className="text-xs sm:text-sm font-medium text-zinc-500 dark:text-zinc-400">{label}</p>
      <p className="mt-1 text-lg sm:text-xl lg:text-2xl font-bold text-zinc-900 dark:text-zinc-100">{value}</p>
      {subtitle && (
        <p className="mt-1 text-[11px] sm:text-xs text-zinc-400 dark:text-zinc-500">{subtitle}</p>
      )}
    </div>
  )
}
