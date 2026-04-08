import { Construction } from 'lucide-react'

export default function ComingSoon({ title }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <div className="mb-4 rounded-full bg-[var(--primary-light)] p-4">
        <Construction size={40} className="text-[var(--primary)]" />
      </div>
      <h1 className="text-xl font-bold text-[var(--foreground)]">{title}</h1>
      <p className="mt-2 text-sm text-[var(--gray-500)]">This dashboard is coming in Phase 2.</p>
    </div>
  )
}
