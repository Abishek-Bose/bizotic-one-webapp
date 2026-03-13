export function SkeletonCard() {
  return (
    <div className="animate-pulse rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
      <div className="h-3 w-20 rounded bg-zinc-200 dark:bg-zinc-700" />
      <div className="mt-2 h-6 w-16 rounded bg-zinc-200 dark:bg-zinc-700" />
    </div>
  )
}

export function SkeletonTable({ rows = 5, cols = 4 }) {
  return (
    <div className="animate-pulse overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
      <div className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50 px-4 py-3 flex gap-8">
        {Array.from({ length: cols }).map((_, i) => (
          <div key={i} className="h-3 w-24 rounded bg-zinc-200 dark:bg-zinc-700" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="border-b border-zinc-100 dark:border-zinc-800 px-4 py-3.5 flex gap-8 last:border-0">
          {Array.from({ length: cols }).map((_, c) => (
            <div key={c} className="h-3 w-24 rounded bg-zinc-100 dark:bg-zinc-800" />
          ))}
        </div>
      ))}
    </div>
  )
}

export function SkeletonChart() {
  return (
    <div className="animate-pulse rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
      <div className="h-3 w-32 rounded bg-zinc-200 dark:bg-zinc-700 mb-4" />
      <div className="flex items-end gap-3 h-[250px] pt-8">
        {[40, 65, 45, 80, 55, 70, 50, 60].map((h, i) => (
          <div key={i} className="flex-1 rounded-t bg-zinc-100 dark:bg-zinc-800" style={{ height: `${h}%` }} />
        ))}
      </div>
    </div>
  )
}

export function SkeletonPage() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-6 w-40 rounded bg-zinc-200 dark:bg-zinc-700" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
      </div>
      <SkeletonTable />
    </div>
  )
}
